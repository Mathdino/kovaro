import { LOCALE_TAG, type Locale, type Messages } from "./messages";

/** Substitui {chave} no texto. */
export const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));

/** Data civil "YYYY-MM-DD" formatada sem fuso (é uma data, não um instante). */
export function fmtDate(locale: Locale, iso: string, opts: Intl.DateTimeFormatOptions = { day: "2-digit", month: "short", year: "numeric" }) {
  return new Intl.DateTimeFormat(LOCALE_TAG[locale], { ...opts, timeZone: "UTC" }).format(new Date(iso + "T00:00:00Z"));
}

/** Instante (ex.: última sincronização) no fuso informado. */
export function fmtDateTime(locale: Locale, d: Date | string | null | undefined, timeZone: string) {
  if (!d) return "—";
  return new Intl.DateTimeFormat(LOCALE_TAG[locale], { timeZone, day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(d));
}

export function fmtMoney(locale: Locale, amount: number | string, currency: string) {
  return new Intl.NumberFormat(LOCALE_TAG[locale], { style: "currency", currency }).format(Number(amount));
}

export function fmtNumber(locale: Locale, n: number, opts?: Intl.NumberFormatOptions) {
  return new Intl.NumberFormat(LOCALE_TAG[locale], opts).format(n);
}

export function fmtAgo(m: Messages, d: Date | string | null | undefined, now = Date.now()) {
  if (!d) return m.common.never;
  const diff = Math.max(0, now - new Date(d).getTime());
  const min = Math.floor(diff / 60_000);
  if (min < 1) return m.time.justNow;
  if (min < 60) return fill(m.time.minutesAgo, { n: min });
  const h = Math.floor(min / 60);
  if (h < 48) return fill(m.time.hoursAgo, { n: h });
  return fill(m.time.daysAgo, { n: Math.floor(h / 24) });
}
