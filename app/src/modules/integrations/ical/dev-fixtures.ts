/*
 * Calendários de DEMONSTRAÇÃO (só dev): imitam o formato que Airbnb e Booking.com exportam,
 * com datas relativas a hoje. Nome: "p<n>-airbnb" ou "p<n>-booking" (n = 1..6).
 * O imóvel 2 tem um conflito proposital (Booking sobrepõe uma reserva do Airbnb).
 */
import { addDays, todayIn } from "@/lib/dates";

type Ev = { uid: string; start: number; nights: number; summary: string };

const AIRBNB: Record<number, Ev[]> = {
  1: [{ uid: "a1-1", start: 2, nights: 4, summary: "Reserved" }, { uid: "a1-2", start: 12, nights: 3, summary: "Reserved" }, { uid: "a1-3", start: 26, nights: 6, summary: "Reserved" }, { uid: "a1-b", start: 40, nights: 2, summary: "Airbnb (Not available)" }],
  2: [{ uid: "a2-1", start: 0, nights: 3, summary: "Reserved" }, { uid: "a2-2", start: 8, nights: 5, summary: "Reserved" }, { uid: "a2-3", start: 21, nights: 4, summary: "Reserved" }],
  3: [{ uid: "a3-1", start: 5, nights: 7, summary: "Reserved" }, { uid: "a3-2", start: 18, nights: 2, summary: "Reserved" }],
  4: [{ uid: "a4-1", start: 1, nights: 2, summary: "Reserved" }, { uid: "a4-2", start: 15, nights: 10, summary: "Reserved" }],
  5: [{ uid: "a5-1", start: 3, nights: 3, summary: "Reserved" }, { uid: "a5-2", start: 9, nights: 4, summary: "Reserved" }, { uid: "a5-3", start: 30, nights: 5, summary: "Reserved" }],
  6: [{ uid: "a6-1", start: 7, nights: 5, summary: "Reserved" }],
};

const BOOKING: Record<number, Ev[]> = {
  1: [{ uid: "b1-1", start: 6, nights: 4, summary: "CLOSED - Not available" }, { uid: "b1-2", start: 18, nights: 5, summary: "CLOSED - Not available" }],
  2: [{ uid: "b2-1", start: 3, nights: 3, summary: "CLOSED - Not available" }, { uid: "b2-2", start: 11, nights: 4, summary: "CLOSED - Not available" }], // b2-2 conflita com a2-2
  3: [{ uid: "b3-1", start: 0, nights: 4, summary: "CLOSED - Not available" }, { uid: "b3-2", start: 24, nights: 6, summary: "CLOSED - Not available" }],
  4: [{ uid: "b4-1", start: 4, nights: 6, summary: "CLOSED - Not available" }],
  5: [{ uid: "b5-1", start: 14, nights: 7, summary: "CLOSED - Not available" }],
  6: [{ uid: "b6-1", start: 1, nights: 3, summary: "CLOSED - Not available" }, { uid: "b6-2", start: 16, nights: 8, summary: "CLOSED - Not available" }],
};

const compact = (d: string) => d.replaceAll("-", "");

export function fixtureIcs(name: string): string | null {
  const m = /^p([1-6])-(airbnb|booking)$/.exec(name);
  if (!m) return null;
  const n = Number(m[1]);
  const isAirbnb = m[2] === "airbnb";
  const events = (isAirbnb ? AIRBNB : BOOKING)[n];
  const today = todayIn("Europe/Berlin");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", isAirbnb ? "PRODID:-//Airbnb Inc//Hosting Calendar 1.0//EN" : "PRODID:-//admin.booking.com//EN", "CALSCALE:GREGORIAN"];
  for (const e of events) {
    const s = addDays(today, e.start);
    lines.push("BEGIN:VEVENT", `DTSTAMP:20261101T000000Z`, `DTSTART;VALUE=DATE:${compact(s)}`, `DTEND;VALUE=DATE:${compact(addDays(s, e.nights))}`, `SUMMARY:${e.summary}`, `UID:${e.uid}-${isAirbnb ? "airbnb" : "booking"}@demo`, "END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n") + "\r\n";
}
