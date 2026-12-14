import "server-only";
import { prisma, type Tx } from "@/lib/prisma";
import { addDays, eachNight, hasOverlap, toISODate, todayIn, type ISODate } from "@/lib/dates";

/*
 * Passo por imóvel, depois de cada importação ou bloqueio manual:
 *  1. Eco: bloqueio sem garantia (UNKNOWN_BLOCK) vindo do canal X cujas noites já estão TODAS cobertas pelo que
 *     o KOVARO publica para X (bloqueios manuais + itens de outros canais criados ANTES dele) = eco do nosso feed.
 *     A regra "criado antes" impede que dois bloqueios se marquem como eco um do outro e liberem as datas.
 *  2. Conflitos: sobreposição de noites entre origens diferentes (não-eco). Alerta; nunca cancela nada.
 */

type Item = {
  key: string;
  kind: "RES" | "BLOCK";
  id: string;
  source: "AIRBNB" | "BOOKING" | "MANUAL" | "UNKNOWN";
  state: "ACTIVE" | "UNKNOWN_BLOCK" | "MANUAL";
  start: ISODate;
  end: ISODate;
  createdAt: Date;
  isEcho: boolean;
};

export function computeEchoes(items: Item[]): Set<string> {
  const echoes = new Set<string>();
  const sorted = [...items].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  for (const it of sorted) {
    if (it.kind !== "RES" || it.state !== "UNKNOWN_BLOCK" || (it.source !== "AIRBNB" && it.source !== "BOOKING")) continue;
    const covered = new Set<string>();
    for (const o of sorted) {
      if (o === it) continue;
      const publishedToSource = o.kind === "BLOCK" || (o.source !== it.source && o.createdAt < it.createdAt && !echoes.has(o.key));
      if (!publishedToSource || !hasOverlap(o, it)) continue;
      for (const n of eachNight(o.start, o.end)) covered.add(n);
    }
    if (eachNight(it.start, it.end).every((n) => covered.has(n))) echoes.add(it.key);
  }
  return echoes;
}

export type ConflictPair = { a: Item; b: Item; nights: ISODate[] };

export function computeConflicts(items: Item[], echoes: Set<string>): ConflictPair[] {
  const live = items.filter((i) => !echoes.has(i.key));
  const out: ConflictPair[] = [];
  for (let i = 0; i < live.length; i++) {
    for (let j = i + 1; j < live.length; j++) {
      const a = live[i], b = live[j];
      if (a.source === b.source && a.source !== "MANUAL") continue; // o próprio canal não exporta sobreposição real
      if (a.kind === "BLOCK" && b.kind === "BLOCK") continue;
      if (!hasOverlap(a, b)) continue;
      const s = a.start > b.start ? a.start : b.start;
      const e = a.end < b.end ? a.end : b.end;
      out.push({ a, b, nights: eachNight(s, e) });
    }
  }
  return out;
}

export async function loadItems(db: Tx | typeof prisma, propertyId: string, from: ISODate): Promise<Item[]> {
  const fromDate = new Date(from + "T00:00:00Z");
  const [res, blocks] = await Promise.all([
    db.reservation.findMany({
      where: { propertyId, status: { in: ["ACTIVE", "UNKNOWN_BLOCK"] }, checkOutDate: { gt: fromDate } },
      select: { id: true, sourceChannel: true, status: true, checkInDate: true, checkOutDate: true, createdAt: true, isEcho: true },
    }),
    db.availabilityBlock.findMany({ where: { propertyId, deletedAt: null, endDate: { gt: fromDate } }, select: { id: true, startDate: true, endDate: true, createdAt: true } }),
  ]);
  return [
    ...res.map((r) => ({ key: "r:" + r.id, kind: "RES" as const, id: r.id, source: r.sourceChannel, state: r.status as "ACTIVE" | "UNKNOWN_BLOCK", start: toISODate(r.checkInDate), end: toISODate(r.checkOutDate), createdAt: r.createdAt, isEcho: r.isEcho })),
    ...blocks.map((b) => ({ key: "b:" + b.id, kind: "BLOCK" as const, id: b.id, source: "MANUAL" as const, state: "MANUAL" as const, start: toISODate(b.startDate), end: toISODate(b.endDate), createdAt: b.createdAt, isEcho: false })),
  ];
}

/** Recalcula ecos e conflitos do imóvel e sincroniza a tabela SyncIssue. Retorna nº de conflitos abertos. */
export async function refreshPropertyState(propertyId: string): Promise<number> {
  const prop = await prisma.property.findUniqueOrThrow({ where: { id: propertyId }, select: { organizationId: true, timezone: true } });
  const from = addDays(todayIn(prop.timezone), -1);
  const items = await loadItems(prisma, propertyId, from);
  const echoes = computeEchoes(items);

  const toEcho = items.filter((i) => i.kind === "RES" && echoes.has(i.key) && !i.isEcho).map((i) => i.id);
  const toUnecho = items.filter((i) => i.kind === "RES" && !echoes.has(i.key) && i.isEcho).map((i) => i.id);
  if (toEcho.length) await prisma.reservation.updateMany({ where: { id: { in: toEcho } }, data: { isEcho: true } });
  if (toUnecho.length) await prisma.reservation.updateMany({ where: { id: { in: toUnecho } }, data: { isEcho: false } });

  const conflicts = computeConflicts(items, echoes);
  const keys = new Set<string>();
  for (const c of conflicts) {
    const dedupeKey = [c.a.key, c.b.key].sort().join("|");
    keys.add(dedupeKey);
    const severity = c.a.state === "ACTIVE" && c.b.state === "ACTIVE" ? "CRITICAL" : "WARNING";
    const details = {
      a: { kind: c.a.kind, id: c.a.id, source: c.a.source, start: c.a.start, end: c.a.end },
      b: { kind: c.b.kind, id: c.b.id, source: c.b.source, start: c.b.start, end: c.b.end },
      nights: c.nights,
    };
    await prisma.syncIssue.upsert({
      where: { propertyId_type_dedupeKey: { propertyId, type: "CONFLICT", dedupeKey } },
      create: { organizationId: prop.organizationId, propertyId, type: "CONFLICT", severity, dedupeKey, details },
      update: { severity, details, resolvedAt: null },
    });
  }
  const open = await prisma.syncIssue.findMany({ where: { propertyId, type: "CONFLICT", resolvedAt: null }, select: { id: true, dedupeKey: true } });
  const stale = open.filter((o) => !keys.has(o.dedupeKey)).map((o) => o.id);
  if (stale.length) await prisma.syncIssue.updateMany({ where: { id: { in: stale } }, data: { resolvedAt: new Date() } });
  return conflicts.length;
}
