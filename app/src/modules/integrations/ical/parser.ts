/*
 * Parser iCalendar (RFC 5545) mínimo e determinístico, focado no que Airbnb/Booking exportam.
 * Sem dependência do fuso do servidor: todas as datas viram "YYYY-MM-DD" no fuso do imóvel.
 *
 * Tratado: linhas dobradas, VALUE=DATE (dia inteiro), DATE-TIME UTC/TZID/flutuante, ausência de DTEND,
 * DURATION, STATUS:CANCELLED, RRULE (DAILY/WEEKLY/MONTHLY/YEARLY + INTERVAL/COUNT/UNTIL/BYDAY semanal),
 * EXDATE, RECURRENCE-ID (instância alterada), UID repetido (último vence) e janela de recorrência.
 */
import { addDays, dateInZone, isISODate, type ISODate } from "@/lib/dates";
import type { ReservationState } from "../contracts/channel-adapter";

export type ParsedEvent = {
  uid: string;
  instanceKey: string;
  start: ISODate;
  end: ISODate; // exclusivo
  state: ReservationState;
  summaryKind: "RESERVED" | "BLOCKED";
  echoHint: boolean;
};

export type ParseResult = { events: ParsedEvent[]; skipped: number; recurrenceExpanded: number };

export class IcsParseError extends Error {
  constructor(public code: "NOT_ICALENDAR" | "EMPTY") { super(code); }
}

type Prop = { name: string; params: Record<string, string>; value: string };

function unfold(text: string): string[] {
  return text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").replace(/\n[ \t]/g, "").split("\n");
}

function parseLine(line: string): Prop | null {
  // NAME;PARAM=V;PARAM="V:x":VALUE — o ":" do valor é o primeiro fora de aspas.
  let inQ = false, idx = -1;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') inQ = !inQ;
    else if (c === ":" && !inQ) { idx = i; break; }
  }
  if (idx < 0) return null;
  const head = line.slice(0, idx), value = line.slice(idx + 1);
  const parts = head.split(";");
  const params: Record<string, string> = {};
  for (const p of parts.slice(1)) {
    const eq = p.indexOf("=");
    if (eq > 0) params[p.slice(0, eq).toUpperCase()] = p.slice(eq + 1).replace(/^"|"$/g, "");
  }
  return { name: parts[0].toUpperCase(), params, value };
}

const unescapeText = (s: string) => s.replace(/\\n/gi, " ").replace(/\\([,;\\])/g, "$1");

/** Offset (ms) do fuso num instante, via Intl. */
function tzOffsetMs(instant: Date, timeZone: string): number {
  const p = new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(instant);
  const g = (t: string) => Number(p.find((x) => x.type === t)?.value);
  const asUtc = Date.UTC(g("year"), g("month") - 1, g("day"), g("hour") % 24, g("minute"), g("second"));
  return asUtc - instant.getTime();
}

/** Hora civil num fuso → instante UTC. */
function zonedToUtc(y: number, mo: number, d: number, h: number, mi: number, s: number, timeZone: string): Date {
  const guess = Date.UTC(y, mo - 1, d, h, mi, s);
  let t = guess - tzOffsetMs(new Date(guess), timeZone);
  t = guess - tzOffsetMs(new Date(t), timeZone);
  return new Date(t);
}

function validTz(tz: string | undefined): string | undefined {
  if (!tz) return undefined;
  try { new Intl.DateTimeFormat("en", { timeZone: tz }); return tz; } catch { return undefined; }
}

type DateValue = { date: ISODate; allDay: boolean; midnight: boolean };

/** Converte DTSTART/DTEND/RECURRENCE-ID/EXDATE para data civil no fuso do imóvel. */
export function toCivilDate(value: string, params: Record<string, string>, propertyTz: string): DateValue | null {
  const v = value.trim();
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(v);
  if (!m) return null;
  const [, Y, M, D, h, mi, s, z] = m;
  if (!h || params.VALUE === "DATE") {
    const iso = `${Y}-${M}-${D}`;
    return isISODate(iso) ? { date: iso, allDay: true, midnight: true } : null;
  }
  const nums = [Number(Y), Number(M), Number(D), Number(h), Number(mi), Number(s ?? 0)] as const;
  let instant: Date;
  if (z) instant = new Date(Date.UTC(nums[0], nums[1] - 1, nums[2], nums[3], nums[4], nums[5]));
  else {
    const tz = validTz(params.TZID) ?? propertyTz; // flutuante = fuso do imóvel
    instant = zonedToUtc(...nums, tz);
  }
  const date = dateInZone(instant, propertyTz);
  const localTime = new Intl.DateTimeFormat("en-GB", { timeZone: propertyTz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(instant);
  return { date, allDay: false, midnight: localTime === "00:00" };
}

function parseDurationDays(dur: string): number | null {
  const m = /^([+-])?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(dur.trim());
  if (!m) return null;
  const days = Number(m[2] ?? 0) * 7 + Number(m[3] ?? 0);
  const hours = Number(m[4] ?? 0) + Number(m[5] ?? 0) / 60;
  return days + (hours > 0 ? Math.ceil(hours / 24) : 0);
}

/** Classificação pelo SUMMARY só para distinguir reserva × bloqueio. Nada do SUMMARY vira nome de hóspede. */
export function classifySummary(summary: string | undefined): "RESERVED" | "BLOCKED" {
  const s = (summary ?? "").toLowerCase();
  if (/not available|nicht verf|indispon|blocked|closed|geschlossen|bloque/.test(s)) return "BLOCKED";
  if (/reserved|reservation|reserviert|reserva|booked|gebucht/.test(s)) return "RESERVED";
  return "BLOCKED";
}

const WEEKDAYS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

type RawEvent = { props: Prop[] };

function first(ev: RawEvent, name: string) { return ev.props.find((p) => p.name === name); }
function all(ev: RawEvent, name: string) { return ev.props.filter((p) => p.name === name); }

/** Expande RRULE (subconjunto) a partir de start, dentro da janela [from, to). */
export function expandRRule(rule: string, start: ISODate, window: { from: ISODate; to: ISODate }, maxInstances = 400): ISODate[] {
  const r: Record<string, string> = {};
  for (const part of rule.split(";")) { const [k, v] = part.split("="); if (k && v) r[k.toUpperCase()] = v.toUpperCase(); }
  const freq = r.FREQ;
  const interval = Math.max(1, Number(r.INTERVAL ?? 1));
  const count = r.COUNT ? Number(r.COUNT) : Infinity;
  const until = r.UNTIL ? `${r.UNTIL.slice(0, 4)}-${r.UNTIL.slice(4, 6)}-${r.UNTIL.slice(6, 8)}` : undefined;
  const byday = r.BYDAY ? r.BYDAY.split(",").map((d) => WEEKDAYS.indexOf(d.slice(-2))).filter((d) => d >= 0) : null;
  const out: ISODate[] = [];
  let n = 0;
  const push = (d: ISODate) => {
    n++;
    if (d >= window.from && d < window.to) out.push(d);
  };
  const stop = (d: ISODate) => n >= count || (until !== undefined && d > until) || d >= window.to || out.length >= maxInstances;

  if (freq === "DAILY") {
    for (let d = start; !stop(d); d = addDays(d, interval)) push(d);
  } else if (freq === "WEEKLY") {
    const startDow = new Date(start + "T00:00:00Z").getUTCDay();
    const days = byday && byday.length ? [...byday].sort() : [startDow];
    const weekStart = addDays(start, -startDow);
    outer: for (let w = weekStart; ; w = addDays(w, 7 * interval)) {
      for (const dow of days) {
        const d = addDays(w, dow);
        if (d < start) continue;
        if (stop(d)) break outer;
        push(d);
      }
      if (w > window.to) break;
    }
  } else if (freq === "MONTHLY" || freq === "YEARLY") {
    const [y, m, day] = start.split("-").map(Number);
    for (let i = 0; ; i++) {
      const months = (freq === "MONTHLY" ? 1 : 12) * interval * i;
      const dt = new Date(Date.UTC(y, m - 1 + months, day));
      if (dt.getUTCDate() !== day) { if (i > 2000) break; continue; } // dia 31 em mês curto: pula (RFC)
      const d = dt.toISOString().slice(0, 10);
      if (stop(d)) break;
      push(d);
    }
  } else {
    push(start);
  }
  return out;
}

export function parseIcs(text: string, opts: { propertyTz: string; window: { from: ISODate; to: ISODate } }): ParseResult {
  const lines = unfold(text.replace(/^﻿/, ""));
  const firstReal = lines.find((l) => l.trim() !== "");
  if (!firstReal || firstReal.trim().toUpperCase() !== "BEGIN:VCALENDAR" || !lines.some((l) => l.trim().toUpperCase() === "END:VCALENDAR")) {
    throw new IcsParseError("NOT_ICALENDAR");
  }

  const raw: RawEvent[] = [];
  let cur: RawEvent | null = null;
  let depth = 0; // ignora VALARM e afins dentro do VEVENT
  for (const line of lines) {
    const t = line.trim();
    if (!t) continue;
    const up = t.toUpperCase();
    if (up === "BEGIN:VEVENT") { cur = { props: [] }; depth = 0; continue; }
    if (up === "END:VEVENT") { if (cur) raw.push(cur); cur = null; continue; }
    if (!cur) continue;
    if (up.startsWith("BEGIN:")) { depth++; continue; }
    if (up.startsWith("END:")) { depth = Math.max(0, depth - 1); continue; }
    if (depth > 0) continue;
    const p = parseLine(t);
    if (p) cur.props.push(p);
  }

  const tz = opts.propertyTz;
  let skipped = 0, recurrenceExpanded = 0;
  // Overrides por RECURRENCE-ID: uid → instanceKey → evento
  const overrides = new Map<string, Map<string, RawEvent>>();
  const masters: RawEvent[] = [];
  for (const ev of raw) {
    const uid = first(ev, "UID")?.value.trim();
    if (!uid) { skipped++; continue; }
    const rid = first(ev, "RECURRENCE-ID");
    if (rid) {
      const d = toCivilDate(rid.value, rid.params, tz);
      if (!d) { skipped++; continue; }
      if (!overrides.has(uid)) overrides.set(uid, new Map());
      overrides.get(uid)!.set(d.date, ev);
    } else masters.push(ev);
  }

  const result = new Map<string, ParsedEvent>(); // chave uid|instance → último vence (UID repetido)

  const build = (ev: RawEvent, uid: string, instanceKey: string, startOverride?: ISODate): ParsedEvent | null => {
    const ds = first(ev, "DTSTART");
    if (!ds) return null;
    const s = toCivilDate(ds.value, ds.params, tz);
    if (!s) return null;
    const de = first(ev, "DTEND");
    const dur = first(ev, "DURATION");
    let lengthDays: number;
    if (de) {
      const e = toCivilDate(de.value, de.params, tz);
      if (!e) return null;
      lengthDays = Math.round((Date.parse(e.date) - Date.parse(s.date)) / 86_400_000);
      // DATE-TIME que termina no mesmo dia (ou antes): ocupa ao menos a noite do início
      if (!e.allDay && lengthDays <= 0) lengthDays = 1;
    } else if (dur) {
      lengthDays = Math.max(1, parseDurationDays(dur.value) ?? 1);
    } else {
      lengthDays = 1; // RFC: dia inteiro sem DTEND = 1 dia
    }
    if (lengthDays <= 0) return null;
    const start = startOverride ?? s.date;
    const status = first(ev, "STATUS")?.value.trim().toUpperCase();
    const summary = first(ev, "SUMMARY") ? unescapeText(first(ev, "SUMMARY")!.value) : undefined;
    const kind = classifySummary(summary);
    const state: ReservationState = status === "CANCELLED" ? "CANCELLED" : kind === "RESERVED" ? "ACTIVE" : "UNKNOWN_BLOCK";
    return { uid, instanceKey, start, end: addDays(start, lengthDays), state, summaryKind: kind, echoHint: /@kovaro\b/i.test(uid) || /\bKOVARO\b/.test(summary ?? "") };
  };

  for (const ev of masters) {
    const uid = first(ev, "UID")!.value.trim();
    const rrule = first(ev, "RRULE");
    if (!rrule) {
      const p = build(ev, uid, "");
      if (p) result.set(`${uid}|`, p); else skipped++;
      continue;
    }
    const ds = first(ev, "DTSTART");
    const s = ds ? toCivilDate(ds.value, ds.params, tz) : null;
    if (!s) { skipped++; continue; }
    const ex = new Set<string>();
    for (const e of all(ev, "EXDATE")) for (const v of e.value.split(",")) { const d = toCivilDate(v, e.params, tz); if (d) ex.add(d.date); }
    const ovs = overrides.get(uid);
    for (const day of expandRRule(rrule.value, s.date, opts.window)) {
      if (ex.has(day)) continue;
      const ov = ovs?.get(day);
      const p = ov ? build(ov, uid, day) : build(ev, uid, day, day);
      if (p) { result.set(`${uid}|${day}`, p); recurrenceExpanded++; }
    }
    ovs?.forEach((ov, key) => { if (!result.has(`${uid}|${key}`)) { const p = build(ov, uid, key); if (p && p.start >= opts.window.from && p.start < opts.window.to) result.set(`${uid}|${key}`, p); } });
  }
  // Overrides cujo mestre não veio no arquivo
  for (const [uid, map] of overrides) {
    if (masters.some((m) => first(m, "UID")!.value.trim() === uid)) continue;
    map.forEach((ov, key) => { const p = build(ov, uid, key); if (p) result.set(`${uid}|${key}`, p); });
  }

  return { events: [...result.values()], skipped, recurrenceExpanded };
}
