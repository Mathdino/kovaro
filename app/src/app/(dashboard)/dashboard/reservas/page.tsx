import Link from "next/link";
import { requirePage } from "@/lib/auth/session";
import { getT } from "@/lib/i18n/server";
import { fmtDate, fmtMoney } from "@/lib/i18n/format";
import { addDays, isISODate, nightsBetween, toISODate, todayIn } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { listReservations } from "@/modules/reservations/service";
import { ChannelBadge, Empty, PageHeader, Pill, Table, buttonClass, inputClass } from "@/components/ui";
import { ReservationDrawer } from "@/components/ReservationDrawer";

export const metadata = { title: "Reservations" };

type SP = { p?: string; c?: string; s?: string; from?: string; to?: string; r?: string };

export default async function ReservationsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const ctx = await requirePage("reservation:read");
  const { locale, m } = await getT();
  const sp = await searchParams;
  const today = todayIn(ctx.orgTimezone);
  const from = sp.from && isISODate(sp.from) ? sp.from : addDays(today, -7);
  const to = sp.to && isISODate(sp.to) ? sp.to : addDays(today, 180);
  const status = sp.s === "ACTIVE" || sp.s === "CANCELLED" || sp.s === "UNKNOWN_BLOCK" ? sp.s : undefined;
  const channel = sp.c === "AIRBNB" || sp.c === "BOOKING" ? sp.c : undefined;
  const propertyId = sp.p && /^[0-9a-f-]{36}$/i.test(sp.p) ? sp.p : undefined;

  const rows = (await listReservations(ctx, { propertyId, channel, status, from, to })).filter((r) => status || r.status !== "CANCELLED");
  const props = await prisma.property.findMany({ where: { organizationId: ctx.organizationId, status: { not: "ARCHIVED" } }, select: { id: true, name: true }, orderBy: { name: "asc" } });
  const qs = new URLSearchParams(Object.entries({ p: sp.p, c: sp.c, s: sp.s, from: sp.from, to: sp.to }).filter(([, v]) => v) as [string, string][]).toString();
  const base = "?" + (qs ? qs + "&" : "");

  return (
    <>
      <PageHeader title={m.reservations.title} lead={m.reservations.lead} />
      <form className="grid grid-cols-2 gap-2 rounded-xl border border-line bg-surface p-3 md:grid-cols-[repeat(5,minmax(0,1fr))_auto]">
        <select name="p" defaultValue={sp.p ?? ""} aria-label={m.common.property} className={inputClass}>
          <option value="">{m.common.all} · {m.nav.properties}</option>
          {props.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select name="c" defaultValue={sp.c ?? ""} aria-label={m.common.channel} className={inputClass}>
          <option value="">{m.common.all} · {m.common.channel}</option>
          <option value="AIRBNB">{m.channels.AIRBNB}</option>
          <option value="BOOKING">{m.channels.BOOKING}</option>
        </select>
        <select name="s" defaultValue={sp.s ?? ""} aria-label={m.reservations.state} className={inputClass}>
          <option value="">{m.common.all} · {m.reservations.state}</option>
          <option value="ACTIVE">{m.states.ACTIVE}</option>
          <option value="UNKNOWN_BLOCK">{m.states.UNKNOWN_BLOCK}</option>
          <option value="CANCELLED">{m.states.CANCELLED}</option>
        </select>
        <input type="date" name="from" defaultValue={from} aria-label={m.common.from} className={inputClass} />
        <input type="date" name="to" defaultValue={to} aria-label={m.common.to} className={inputClass} />
        <button className={buttonClass("secondary")}>{m.common.filter}</button>
      </form>

      {rows.length === 0 ? <Empty title={m.reservations.empty} /> : (
        <>
          <div className="hidden overflow-hidden rounded-xl border border-line bg-surface md:block">
            <Table head={[m.common.property, m.reservations.source, m.calendar.checkin, m.calendar.checkout, m.common.nights, m.reservations.guest, m.reservations.amount, m.reservations.state]}>
              {rows.map((r) => {
                const s = toISODate(r.checkInDate), e = toISODate(r.checkOutDate);
                return (
                  <tr key={r.id} className="hover:bg-canvas">
                    <td className="px-4 py-2.5"><Link href={`${base}r=${r.id}`} scroll={false} className="font-medium hover:underline">{r.property.name}</Link></td>
                    <td className="px-4 py-2.5"><ChannelBadge source={r.sourceChannel} state={r.status} m={m} /></td>
                    <td className="px-4 py-2.5 whitespace-nowrap tabular-nums">{fmtDate(locale, s, { weekday: "short", day: "2-digit", month: "short" })}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap tabular-nums">{fmtDate(locale, e, { weekday: "short", day: "2-digit", month: "short" })}</td>
                    <td className="px-4 py-2.5 tabular-nums">{nightsBetween(s, e)}</td>
                    <td className="px-4 py-2.5">{r.guestName ?? <span className="text-muted">—</span>}</td>
                    <td className="px-4 py-2.5 tabular-nums">{r.totalAmount ? fmtMoney(locale, r.totalAmount.toString(), r.currency ?? ctx.currency) : <span className="text-muted">—</span>}</td>
                    <td className="px-4 py-2.5">
                      <span className="flex flex-wrap gap-1">
                        {r.status === "CANCELLED" ? <Pill tone="bad">✕ {m.states.CANCELLED}</Pill> : <Pill>{m.states[r.status]}</Pill>}
                        {r.inConflict && <Pill tone="bad">! {m.reservations.conflict}</Pill>}
                        {r.missingCount > 0 && r.status !== "CANCELLED" && <Pill tone="warn">▲ {m.calendar.suspect}</Pill>}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </Table>
          </div>
          <ul className="space-y-2 md:hidden">
            {rows.map((r) => {
              const s = toISODate(r.checkInDate), e = toISODate(r.checkOutDate);
              return (
                <li key={r.id}>
                  <Link href={`${base}r=${r.id}`} scroll={false} className="block rounded-xl border border-line bg-surface p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-medium">{r.property.name}</span>
                      <ChannelBadge source={r.sourceChannel} state={r.status} m={m} />
                    </div>
                    <p className="mt-1 text-sm tabular-nums">{fmtDate(locale, s, { day: "2-digit", month: "short" })} → {fmtDate(locale, e, { day: "2-digit", month: "short" })} · {nightsBetween(s, e)} {m.common.nights}</p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {r.status === "CANCELLED" && <Pill tone="bad">✕ {m.states.CANCELLED}</Pill>}
                      {r.inConflict && <Pill tone="bad">! {m.reservations.conflict}</Pill>}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}
      {sp.r && <ReservationDrawer ctx={ctx} id={sp.r} closeHref={qs ? "?" + qs : "?"} />}
    </>
  );
}
