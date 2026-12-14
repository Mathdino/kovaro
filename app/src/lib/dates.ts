/*
 * Datas civis como string ISO "YYYY-MM-DD". Colunas DATE do Postgres chegam como Date à meia-noite UTC;
 * por isso toda conversão usa os campos UTC. Check-out / fim de bloqueio são EXCLUSIVOS.
 */
export type ISODate = string;

const ISO = /^\d{4}-\d{2}-\d{2}$/;
export const isISODate = (s: unknown): s is ISODate => typeof s === "string" && ISO.test(s) && !Number.isNaN(Date.parse(s + "T00:00:00Z"));

export const toISODate = (d: Date): ISODate => d.toISOString().slice(0, 10);
export const fromISODate = (s: ISODate): Date => new Date(s + "T00:00:00.000Z");

export function addDays(s: ISODate, n: number): ISODate {
  const d = fromISODate(s);
  d.setUTCDate(d.getUTCDate() + n);
  return toISODate(d);
}

export const nightsBetween = (start: ISODate, end: ISODate) => Math.round((fromISODate(end).getTime() - fromISODate(start).getTime()) / 86_400_000);

/** Noites ocupadas: [start, end). */
export function eachNight(start: ISODate, end: ISODate): ISODate[] {
  const out: ISODate[] = [];
  for (let d = start; d < end; d = addDays(d, 1)) out.push(d);
  return out;
}

/** Regra de conflito da especificação (6.4): válida só com datas ISO normalizadas. */
export function hasOverlap(a: { start: ISODate; end: ISODate }, b: { start: ISODate; end: ISODate }) {
  return a.start < b.end && b.start < a.end;
}

/** "Hoje" no fuso informado (ex.: fuso do imóvel). */
export function todayIn(timeZone: string, now = new Date()): ISODate {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const get = (t: string) => p.find((x) => x.type === t)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Data civil de um instante no fuso informado. */
export const dateInZone = (instant: Date, timeZone: string): ISODate => todayIn(timeZone, instant);

export function startOfMonth(s: ISODate): ISODate { return s.slice(0, 8) + "01"; }
export function addMonths(s: ISODate, n: number): ISODate {
  const d = fromISODate(startOfMonth(s));
  d.setUTCMonth(d.getUTCMonth() + n);
  return toISODate(d);
}
/** Segunda-feira da semana (ISO). */
export function startOfWeek(s: ISODate): ISODate {
  const dow = (fromISODate(s).getUTCDay() + 6) % 7;
  return addDays(s, -dow);
}

export function isValidTimeZone(tz: string) {
  try { new Intl.DateTimeFormat("en", { timeZone: tz }); return true; } catch { return false; }
}
