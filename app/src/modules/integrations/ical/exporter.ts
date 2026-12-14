/*
 * Gera o .ics de saída (especificação 6.3). Conteúdo mínimo: só indisponibilidade.
 * Nunca nome, telefone, valores, endereço ou observações. SUMMARY genérico.
 */
import { createHash } from "node:crypto";
import type { ISODate } from "@/lib/dates";

export type FeedItem = { uid: string; start: ISODate; end: ISODate };

const compact = (d: ISODate) => d.replaceAll("-", "");

function stamp(d: Date) {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** Dobra linhas em 75 octetos (RFC 5545 3.1). */
function fold(line: string): string {
  const bytes = Buffer.from(line, "utf8");
  if (bytes.length <= 75) return line;
  const out: string[] = [];
  let cur = "";
  for (const ch of line) {
    if (Buffer.byteLength(cur + ch, "utf8") > (out.length ? 74 : 75)) { out.push(cur); cur = ""; }
    cur += ch;
  }
  out.push(cur);
  return out.join("\r\n ");
}

export function renderCalendar(items: FeedItem[], opts: { calName: string; dtstamp: Date; domain: string }): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//KOVARO//PMS//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${opts.calName.replace(/[\r\n,;\\]/g, " ")}`,
  ];
  const sorted = [...items].sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : a.uid < b.uid ? -1 : 1));
  for (const it of sorted) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${it.uid}@${opts.domain}`,
      `DTSTAMP:${stamp(opts.dtstamp)}`,
      `DTSTART;VALUE=DATE:${compact(it.start)}`,
      `DTEND;VALUE=DATE:${compact(it.end)}`,
      "SUMMARY:Not available",
      "TRANSP:OPAQUE",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}

/** ETag estável: depende só do conteúdo (sem DTSTAMP), para 304 funcionar entre leituras. */
export function feedEtag(items: FeedItem[]): string {
  const h = createHash("sha256");
  for (const it of [...items].sort((a, b) => (a.uid < b.uid ? -1 : 1))) h.update(`${it.uid}|${it.start}|${it.end}\n`);
  return `"${h.digest("base64url").slice(0, 32)}"`;
}
