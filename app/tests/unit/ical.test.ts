import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { eachNight, hasOverlap } from "@/lib/dates";
import { IcsParseError, parseIcs } from "@/modules/integrations/ical/parser";
import { feedEtag, renderCalendar } from "@/modules/integrations/ical/exporter";
import { FeedError, isPrivateIp, validateFeedUrl } from "@/modules/integrations/ical/reader";
import { computeConflicts, computeEchoes } from "@/modules/integrations/sync/conflict";

const fx = (name: string) => readFileSync(join(__dirname, "..", "fixtures", name), "utf8");
const W = { propertyTz: "Europe/Berlin", window: { from: "2027-01-01", to: "2028-01-01" } };

describe("parser iCal", () => {
  it("evento dia inteiro 10–13 ocupa as noites 10, 11 e 12 (check-out exclusivo)", () => {
    const { events } = parseIcs(fx("airbnb-basic.ics"), W);
    const r = events.find((e) => e.uid === "res-10-13@airbnb.com")!;
    expect(r).toMatchObject({ start: "2027-03-10", end: "2027-03-13", state: "ACTIVE" });
    expect(eachNight(r.start, r.end)).toEqual(["2027-03-10", "2027-03-11", "2027-03-12"]);
  });

  it("Not available vira UNKNOWN_BLOCK; STATUS:CANCELLED vira CANCELLED", () => {
    const { events } = parseIcs(fx("airbnb-basic.ics"), W);
    expect(events.find((e) => e.uid === "blk-1@airbnb.com")!.state).toBe("UNKNOWN_BLOCK");
    expect(events.find((e) => e.uid === "cancel-1@airbnb.com")!.state).toBe("CANCELLED");
  });

  it("sem DTEND (dia inteiro) = 1 noite; DATE-TIME com TZID usa a data civil do imóvel", () => {
    const { events } = parseIcs(fx("edge-cases.ics"), W);
    expect(events.find((e) => e.uid === "no-dtend")).toMatchObject({ start: "2027-05-01", end: "2027-05-02" });
    // 23:30 em Nova York = dia seguinte em Berlim
    expect(events.find((e) => e.uid === "tz-ny")).toMatchObject({ start: "2027-05-11", end: "2027-05-14" });
    expect(events.find((e) => e.uid === "utc")).toMatchObject({ start: "2027-05-20", end: "2027-05-22" });
  });

  it("UID repetido: a última ocorrência vence (sem duplicar)", () => {
    const { events } = parseIcs(fx("edge-cases.ics"), W);
    const dup = events.filter((e) => e.uid === "dup");
    expect(dup).toHaveLength(1);
    expect(dup[0]).toMatchObject({ start: "2027-06-05", end: "2027-06-08" });
  });

  it("recorrência: RRULE semanal com COUNT, EXDATE e RECURRENCE-ID", () => {
    const { events } = parseIcs(fx("edge-cases.ics"), W);
    const rec = events.filter((e) => e.uid === "weekly").sort((a, b) => (a.start < b.start ? -1 : 1));
    // 4 ocorrências a partir de 2027-07-03 (sábados), menos a EXDATE de 07-10, com a de 07-17 movida para 07-18
    expect(rec.map((e) => [e.instanceKey, e.start, e.end])).toEqual([
      ["2027-07-03", "2027-07-03", "2027-07-05"],
      ["2027-07-17", "2027-07-18", "2027-07-20"],
      ["2027-07-24", "2027-07-24", "2027-07-26"],
    ]);
  });

  it("feed vazio é válido; arquivo inválido lança NOT_ICALENDAR", () => {
    expect(parseIcs(fx("empty.ics"), W).events).toHaveLength(0);
    expect(() => parseIcs("<html>login</html>", W)).toThrow(IcsParseError);
    expect(() => parseIcs("", W)).toThrow(IcsParseError);
  });

  it("linhas dobradas (RFC 5545) são unidas", () => {
    const ics = "BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nUID:fold-\r\n 1\r\nDTSTART;VALUE=DATE:20270801\r\nDTEND;VALUE=DATE:20270803\r\nSUMMARY:Reser\r\n ved\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n";
    expect(parseIcs(ics, W).events[0]).toMatchObject({ uid: "fold-1", state: "ACTIVE", end: "2027-08-03" });
  });
});

describe("regra de conflito por noites (6.4)", () => {
  it("Booking 13–16 é consecutivo a Airbnb 10–13: não conflita", () => {
    expect(hasOverlap({ start: "2027-03-10", end: "2027-03-13" }, { start: "2027-03-13", end: "2027-03-16" })).toBe(false);
  });
  it("12–15 conflita com 10–13", () => {
    expect(hasOverlap({ start: "2027-03-10", end: "2027-03-13" }, { start: "2027-03-12", end: "2027-03-15" })).toBe(true);
  });
});

describe("eco × conflito", () => {
  const t = (s: string) => new Date(s);
  const base = { kind: "RES" as const, isEcho: false };
  it("bloqueio do Booking que só repete a reserva do Airbnb (criado depois) é eco e não gera conflito", () => {
    const items = [
      { ...base, key: "r:a", id: "a", source: "AIRBNB" as const, state: "ACTIVE" as const, start: "2027-03-10", end: "2027-03-13", createdAt: t("2027-01-01") },
      { ...base, key: "r:b", id: "b", source: "BOOKING" as const, state: "UNKNOWN_BLOCK" as const, start: "2027-03-10", end: "2027-03-13", createdAt: t("2027-01-02") },
    ];
    const echoes = computeEchoes(items);
    expect([...echoes]).toEqual(["r:b"]);
    expect(computeConflicts(items, echoes)).toHaveLength(0);
  });
  it("dois bloqueios não se anulam (nunca ambos viram eco)", () => {
    const items = [
      { ...base, key: "r:a", id: "a", source: "AIRBNB" as const, state: "UNKNOWN_BLOCK" as const, start: "2027-03-10", end: "2027-03-13", createdAt: t("2027-01-01") },
      { ...base, key: "r:b", id: "b", source: "BOOKING" as const, state: "UNKNOWN_BLOCK" as const, start: "2027-03-10", end: "2027-03-13", createdAt: t("2027-01-02") },
    ];
    expect(computeEchoes(items).size).toBe(1);
  });
  it("reserva Booking 12–15 × Airbnb 10–13 = conflito de 1 noite", () => {
    const items = [
      { ...base, key: "r:a", id: "a", source: "AIRBNB" as const, state: "ACTIVE" as const, start: "2027-03-10", end: "2027-03-13", createdAt: t("2027-01-01") },
      { ...base, key: "r:b", id: "b", source: "BOOKING" as const, state: "ACTIVE" as const, start: "2027-03-12", end: "2027-03-15", createdAt: t("2027-01-02") },
    ];
    const c = computeConflicts(items, computeEchoes(items));
    expect(c).toHaveLength(1);
    expect(c[0].nights).toEqual(["2027-03-12"]);
  });
});

describe("exportador iCal", () => {
  const ics = renderCalendar([{ uid: "res-1", start: "2027-11-20", end: "2027-11-23" }], { calName: "KOVARO → Airbnb", dtstamp: new Date("2026-11-10T12:00:00Z"), domain: "app.example.com" });
  it("VEVENT mínimo: UID estável, DATE exclusivo, DTSTAMP, SUMMARY genérico", () => {
    expect(ics).toContain("UID:res-1@app.example.com");
    expect(ics).toContain("DTSTART;VALUE=DATE:20271120");
    expect(ics).toContain("DTEND;VALUE=DATE:20271123");
    expect(ics).toContain("DTSTAMP:20261110T120000Z");
    expect(ics).toContain("SUMMARY:Not available");
    expect(ics).not.toMatch(/DESCRIPTION|ATTENDEE|ORGANIZER|LOCATION/);
    expect(ics.split("\r\n").every((l) => Buffer.byteLength(l) <= 75)).toBe(true);
  });
  it("o próprio feed exportado é lido de volta como bloqueio com indício de eco", () => {
    const back = parseIcs(ics, W).events[0];
    expect(back).toMatchObject({ start: "2027-11-20", end: "2027-11-23", state: "UNKNOWN_BLOCK" });
  });
  it("ETag estável independe do DTSTAMP e da ordem", () => {
    const a = feedEtag([{ uid: "x", start: "2027-01-01", end: "2027-01-02" }, { uid: "y", start: "2027-02-01", end: "2027-02-02" }]);
    const b = feedEtag([{ uid: "y", start: "2027-02-01", end: "2027-02-02" }, { uid: "x", start: "2027-01-01", end: "2027-01-02" }]);
    expect(a).toBe(b);
  });
});

describe("SSRF / hosts permitidos", () => {
  const code = (fn: () => unknown) => { try { fn(); return "OK"; } catch (e) { return (e as FeedError).code; } };
  it("aceita só o domínio do canal escolhido, em https", () => {
    expect(code(() => validateFeedUrl("https://www.airbnb.com/calendar/ical/123.ics?s=abc", "AIRBNB"))).toBe("OK");
    expect(code(() => validateFeedUrl("https://www.airbnb.de/calendar/ical/123.ics", "AIRBNB"))).toBe("OK");
    expect(code(() => validateFeedUrl("https://admin.booking.com/hotel/hoteladmin/ical.html?t=x", "BOOKING"))).toBe("OK");
    expect(code(() => validateFeedUrl("https://admin.booking.com/x.ics", "AIRBNB"))).toBe("HOST_NOT_ALLOWED");
    expect(code(() => validateFeedUrl("https://evil-airbnb.com.attacker.io/x.ics", "AIRBNB"))).toBe("HOST_NOT_ALLOWED");
    expect(code(() => validateFeedUrl("ftp://www.airbnb.com/x", "AIRBNB"))).toBe("INVALID_URL");
    expect(code(() => validateFeedUrl("https://169.254.169.254/latest/meta-data", "AIRBNB"))).toBe("HOST_NOT_ALLOWED");
    expect(code(() => validateFeedUrl("https://user:pw@www.airbnb.com/x", "AIRBNB"))).toBe("INVALID_URL");
  });
  it("detecta IPs privados/metadados", () => {
    for (const ip of ["127.0.0.1", "10.1.2.3", "172.16.0.1", "192.168.1.1", "169.254.169.254", "::1", "fd00::1", "::ffff:10.0.0.1", "100.64.0.1"]) expect(isPrivateIp(ip)).toBe(true);
    for (const ip of ["8.8.8.8", "54.230.10.1", "2a03:2880::1"]) expect(isPrivateIp(ip)).toBe(false);
  });
});
