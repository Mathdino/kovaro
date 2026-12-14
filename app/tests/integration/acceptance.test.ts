/*
 * Testes de aceitação obrigatórios (especificação 12) contra o banco real do .env.
 * Cria organizações de teste próprias e apaga tudo no fim.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import http from "node:http";
import { createHash, randomBytes } from "node:crypto";
import type { AddressInfo } from "node:net";
import { prisma } from "@/lib/prisma";
import { encrypt } from "@/lib/crypto";
import type { Ctx } from "@/lib/auth/session";
import { NotFoundError } from "@/lib/errors";
import { getProperty, listProperties } from "@/modules/properties/service";
import { listReservations } from "@/modules/reservations/service";
import { createBlock, deleteBlock } from "@/modules/availability/service";
import { applyFeedEvents, syncListing } from "@/modules/integrations/sync/sync";
import { refreshPropertyState } from "@/modules/integrations/sync/conflict";
import { renderFeedByToken } from "@/modules/integrations/ical/feed";
import type { ParsedEvent } from "@/modules/integrations/ical/parser";

const TODAY = "2026-11-13";
const tag = "test-" + randomBytes(4).toString("hex");
const orgIds: string[] = [];

function ctxFor(organizationId: string, userId: string, role: Ctx["role"] = "OWNER"): Ctx {
  return { userId, sessionId: "s", organizationId, organizationName: tag, orgTimezone: "Europe/Berlin", currency: "EUR", role, name: "T", email: "t@t", locale: "en", isPlatformAdmin: false };
}

async function makeOrg() {
  const org = await prisma.organization.create({ data: { name: `${tag}-${orgIds.length}` } });
  orgIds.push(org.id);
  const user = await prisma.user.create({ data: { name: "T", email: `${tag}-${orgIds.length}@kovaro.test` } });
  await prisma.membership.create({ data: { userId: user.id, organizationId: org.id, role: "OWNER" } });
  const property = await prisma.property.create({ data: { organizationId: org.id, name: "Test Haus", timezone: "Europe/Berlin" } });
  return { org, user, property, ctx: ctxFor(org.id, user.id) };
}

async function makeListing(organizationId: string, propertyId: string, channel: "AIRBNB" | "BOOKING", url?: string) {
  const token = randomBytes(32).toString("base64url");
  const l = await prisma.channelListing.create({
    data: {
      organizationId, propertyId, channel,
      feedTokenHash: createHash("sha256").update(token).digest("hex"), feedTokenEncrypted: encrypt(token),
      ...(url ? { icalImportUrlEncrypted: encrypt(url), icalImportHost: new URL(url).host, status: "DEGRADED" as const } : {}),
    },
  });
  return { listing: l, token };
}

const ev = (uid: string, start: string, end: string, state: ParsedEvent["state"] = "ACTIVE"): ParsedEvent => ({ uid, instanceKey: "", start, end, state, summaryKind: state === "UNKNOWN_BLOCK" ? "BLOCKED" : "RESERVED", echoHint: false });
const resOf = (propertyId: string) => prisma.reservation.findMany({ where: { propertyId }, orderBy: { checkInDate: "asc" } });

let A: Awaited<ReturnType<typeof makeOrg>>;
let B: Awaited<ReturnType<typeof makeOrg>>;
let airbnb: Awaited<ReturnType<typeof makeListing>>;
let booking: Awaited<ReturnType<typeof makeListing>>;

beforeAll(async () => {
  A = await makeOrg();
  B = await makeOrg();
  airbnb = await makeListing(A.org.id, A.property.id, "AIRBNB");
  booking = await makeListing(A.org.id, A.property.id, "BOOKING");
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: { startsWith: tag } } });
  await prisma.organization.deleteMany({ where: { id: { in: orgIds } } });
  await prisma.$disconnect();
});

describe("1. isolamento entre organizações", () => {
  it("usuário de outra organização não lista nem acessa imóvel por ID adivinhado", async () => {
    await expect(getProperty(B.ctx, A.property.id)).rejects.toBeInstanceOf(NotFoundError);
    expect((await listProperties(B.ctx)).map((p) => p.id)).not.toContain(A.property.id);
    await applyFeedEvents(airbnb.listing, [ev("iso-1", "2027-02-01", "2027-02-03")], TODAY);
    expect(await listReservations(B.ctx, {})).toHaveLength(0);
    await expect(createBlock(B.ctx, { propertyId: A.property.id, startDate: "2027-02-10", endDate: "2027-02-12" })).rejects.toBeInstanceOf(NotFoundError);
    await prisma.reservation.deleteMany({ where: { propertyId: A.property.id } });
  });
  it("VIEWER não cria bloqueio (RBAC no servidor)", async () => {
    const viewer = ctxFor(A.org.id, A.user.id, "VIEWER");
    await expect(createBlock(viewer, { propertyId: A.property.id, startDate: "2027-02-10", endDate: "2027-02-12" })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});

describe("2–6. importação, consecutivas, conflito, idempotência, alteração", () => {
  it("Airbnb 10–13 + Booking 13–16 são consecutivas e não conflitam", async () => {
    await applyFeedEvents(airbnb.listing, [ev("a-1", "2027-03-10", "2027-03-13")], TODAY);
    await applyFeedEvents(booking.listing, [ev("b-1", "2027-03-13", "2027-03-16", "UNKNOWN_BLOCK")], TODAY);
    expect(await refreshPropertyState(A.property.id)).toBe(0);
  });

  it("Booking 12–15 conflita com 10–13: alerta, sem cancelamento automático", async () => {
    await applyFeedEvents(booking.listing, [ev("b-1", "2027-03-13", "2027-03-16", "UNKNOWN_BLOCK"), ev("b-2", "2027-03-12", "2027-03-15", "ACTIVE")], TODAY);
    expect(await refreshPropertyState(A.property.id)).toBeGreaterThanOrEqual(1);
    const issue = await prisma.syncIssue.findFirst({ where: { propertyId: A.property.id, type: "CONFLICT", resolvedAt: null } });
    expect(issue).not.toBeNull();
    const rs = await resOf(A.property.id);
    expect(rs.every((r) => r.status !== "CANCELLED")).toBe(true);
  });

  it("importar o mesmo feed várias vezes não duplica", async () => {
    const before = await prisma.reservation.count({ where: { propertyId: A.property.id } });
    for (let i = 0; i < 3; i++) await applyFeedEvents(airbnb.listing, [ev("a-1", "2027-03-10", "2027-03-13")], TODAY);
    expect(await prisma.reservation.count({ where: { propertyId: A.property.id } })).toBe(before);
  });

  it("mesmo UID com datas alteradas atualiza a reserva (não cria outra) e registra histórico", async () => {
    const before = await prisma.reservation.count({ where: { propertyId: A.property.id } });
    const s = await applyFeedEvents(airbnb.listing, [ev("a-1", "2027-03-09", "2027-03-13")], TODAY);
    expect(s.updated).toBe(1);
    expect(await prisma.reservation.count({ where: { propertyId: A.property.id } })).toBe(before);
    const ref = await prisma.reservationExternalRef.findFirstOrThrow({ where: { scopeKey: airbnb.listing.id, externalId: "a-1" }, include: { reservation: { include: { changes: true } } } });
    expect(ref.reservation.checkInDate.toISOString().slice(0, 10)).toBe("2027-03-09");
    expect(ref.reservation.changes.map((c) => c.kind)).toContain("UPDATED");
  });
});

describe("7. cancelamento e reconciliação", () => {
  it("STATUS:CANCELLED cancela (sem apagar)", async () => {
    await applyFeedEvents(airbnb.listing, [ev("a-1", "2027-03-09", "2027-03-13"), ev("a-2", "2027-04-01", "2027-04-05")], TODAY);
    await applyFeedEvents(airbnb.listing, [ev("a-1", "2027-03-09", "2027-03-13"), ev("a-2", "2027-04-01", "2027-04-05", "CANCELLED")], TODAY);
    const r = await prisma.reservationExternalRef.findFirstOrThrow({ where: { scopeKey: airbnb.listing.id, externalId: "a-2" }, include: { reservation: true } });
    expect(r.reservation.status).toBe("CANCELLED");
    expect(r.reservation.cancelReason).toBe("STATUS_CANCELLED");
  });

  it("ausência do feed: suspeito primeiro; cancela só após 3 leituras e 30 min", async () => {
    const full = [ev("a-1", "2027-03-09", "2027-03-13"), ev("a-3", "2027-05-01", "2027-05-04")];
    await applyFeedEvents(airbnb.listing, full, TODAY);
    const without = [ev("a-1", "2027-03-09", "2027-03-13")];
    await applyFeedEvents(airbnb.listing, without, TODAY);
    let r = await prisma.reservationExternalRef.findFirstOrThrow({ where: { scopeKey: airbnb.listing.id, externalId: "a-3" }, include: { reservation: true } });
    expect(r.reservation.status).toBe("ACTIVE");
    expect(r.reservation.missingCount).toBe(1);
    await applyFeedEvents(airbnb.listing, without, TODAY);
    await prisma.reservation.update({ where: { id: r.reservationId }, data: { missingSince: new Date(Date.now() - 31 * 60_000) } });
    await applyFeedEvents(airbnb.listing, without, TODAY);
    r = await prisma.reservationExternalRef.findFirstOrThrow({ where: { scopeKey: airbnb.listing.id, externalId: "a-3" }, include: { reservation: true } });
    expect(r.reservation.status).toBe("CANCELLED");
    expect(r.reservation.cancelReason).toBe("REMOVED_FROM_FEED");
  });

  it("reaparecer no feed zera o contador de ausência", async () => {
    await applyFeedEvents(airbnb.listing, [ev("a-1", "2027-03-09", "2027-03-13")], TODAY);
    const before = await prisma.reservationExternalRef.findFirstOrThrow({ where: { scopeKey: airbnb.listing.id, externalId: "a-1" }, include: { reservation: true } });
    expect(before.reservation.missingCount).toBe(0);
  });
});

describe("8–10. feeds de saída", () => {
  it("feed para Booking traz a reserva do Airbnb; feed para Airbnb não a republica", async () => {
    const toBooking = (await renderFeedByToken(booking.token))!;
    const toAirbnb = (await renderFeedByToken(airbnb.token))!;
    const a1 = await prisma.reservationExternalRef.findFirstOrThrow({ where: { scopeKey: airbnb.listing.id, externalId: "a-1" } });
    expect(toBooking.body).toContain(`UID:res-${a1.reservationId}@`);
    expect(toAirbnb.body).not.toContain(`UID:res-${a1.reservationId}@`);
    const b2 = await prisma.reservationExternalRef.findFirstOrThrow({ where: { scopeKey: booking.listing.id, externalId: "b-2" } });
    expect(toAirbnb.body).toContain(`UID:res-${b2.reservationId}@`);
    expect(toBooking.body).not.toContain(`UID:res-${b2.reservationId}@`);
  });

  it("sem PII: nome, valor e observações nunca aparecem no feed", async () => {
    const a1 = await prisma.reservationExternalRef.findFirstOrThrow({ where: { scopeKey: airbnb.listing.id, externalId: "a-1" } });
    await prisma.reservation.update({ where: { id: a1.reservationId }, data: { guestName: "Maria Mustermann", totalAmount: "987.65", currency: "EUR", notes: "Tel +49 170 1234567" } });
    const body = (await renderFeedByToken(booking.token))!.body;
    expect(body).not.toMatch(/Mustermann|987|\+49|Tel|Test Haus/);
    expect(body).toContain("SUMMARY:Not available");
  });

  it("bloqueio manual sai nos dois feeds e some após exclusão autorizada", async () => {
    const b = await createBlock(A.ctx, { propertyId: A.property.id, startDate: "2027-06-01", endDate: "2027-06-04", reason: "Renovierung" });
    for (const t of [airbnb.token, booking.token]) {
      const body = (await renderFeedByToken(t))!.body;
      expect(body).toContain(`UID:blk-${b.id}@`);
      expect(body).toContain("DTEND;VALUE=DATE:20270604");
      expect(body).not.toContain("Renovierung");
    }
    await deleteBlock(A.ctx, b.id);
    for (const t of [airbnb.token, booking.token]) expect((await renderFeedByToken(t))!.body).not.toContain(`UID:blk-${b.id}@`);
  });

  it("token inválido ou rotacionado → sem feed", async () => {
    expect(await renderFeedByToken("x".repeat(43))).toBeNull();
    expect(await renderFeedByToken("../../etc/passwd")).toBeNull();
  });
});

describe("11. resiliência (download real por HTTP)", () => {
  let server: http.Server;
  let base = "";
  let mode: "ok" | "500" | "html" | "empty" = "ok";
  const OK = "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\nUID:r-1\r\nDTSTART;VALUE=DATE:20270810\r\nDTEND;VALUE=DATE:20270813\r\nSUMMARY:Reserved\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n";
  let C: Awaited<ReturnType<typeof makeOrg>>;
  let listingId = "";

  beforeAll(async () => {
    server = http.createServer((_, res) => {
      if (mode === "500") { res.writeHead(500); res.end("err"); return; }
      res.writeHead(200, { "Content-Type": "text/calendar" });
      res.end(mode === "html" ? "<html>login</html>" : mode === "empty" ? "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nEND:VCALENDAR\r\n" : OK);
    });
    await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    C = await makeOrg();
    listingId = (await makeListing(C.org.id, C.property.id, "AIRBNB", `${base}/cal.ics`)).listing.id;
  });
  afterAll(() => new Promise<void>((r) => server.close(() => r())));

  it("primeira leitura OK importa e marca HEALTHY", async () => {
    mode = "ok";
    expect((await syncListing(listingId, "manual")).status).toBe("SUCCESS");
    expect((await prisma.channelListing.findUniqueOrThrow({ where: { id: listingId } })).status).toBe("HEALTHY");
    expect(await prisma.reservation.count({ where: { propertyId: C.property.id, status: "ACTIVE" } })).toBe(1);
  });

  for (const [m, code] of [["500", "HTTP_ERROR"], ["html", "NOT_ICALENDAR"], ["empty", "UNEXPECTED_EMPTY"]] as const) {
    it(`${code}: preserva o último snapshot e sinaliza`, async () => {
      mode = m;
      const r = await syncListing(listingId, "manual");
      expect(r).toMatchObject({ status: "FAILED", errorCode: code });
      expect(await prisma.reservation.count({ where: { propertyId: C.property.id, status: "ACTIVE" } })).toBe(1);
      const l = await prisma.channelListing.findUniqueOrThrow({ where: { id: listingId } });
      expect(["DEGRADED", "ERROR"]).toContain(l.status);
      expect(l.lastErrorCode).toBe(code);
      expect(await prisma.syncIssue.count({ where: { propertyId: C.property.id, resolvedAt: null } })).toBeGreaterThan(0);
    });
  }

  it("servidor fora do ar (rede) também preserva os dados", async () => {
    const dead = await makeListing(C.org.id, C.property.id, "BOOKING", "http://127.0.0.1:9/cal.ics");
    const r = await syncListing(dead.listing.id, "manual");
    expect(r).toMatchObject({ status: "FAILED", errorCode: "NETWORK" });
    expect(await prisma.reservation.count({ where: { propertyId: C.property.id, status: "ACTIVE" } })).toBe(1);
  });

  it("volta ao normal: HEALTHY e alertas de falha resolvidos", async () => {
    mode = "ok";
    expect((await syncListing(listingId, "manual")).status).toBe("SUCCESS");
    const l = await prisma.channelListing.findUniqueOrThrow({ where: { id: listingId } });
    expect(l.status).toBe("HEALTHY");
    expect(l.consecutiveFailures).toBe(0);
    expect(await prisma.syncIssue.count({ where: { propertyId: C.property.id, dedupeKey: listingId, resolvedAt: null } })).toBe(0);
  });
});
