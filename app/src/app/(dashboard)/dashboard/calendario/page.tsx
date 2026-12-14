import Link from "next/link";
import { requirePage } from "@/lib/auth/session";
import { can } from "@/lib/auth/rbac";
import { getT } from "@/lib/i18n/server";
import { fmtDate } from "@/lib/i18n/format";
import { addDays, addMonths, isISODate, startOfWeek, todayIn } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { calendarData } from "@/modules/reservations/service";
import { PageHeader, buttonClass, cx, inputClass } from "@/components/ui";
import { CalendarLegend, CalendarList, UnifiedCalendar, monthRange, weekRange } from "@/components/UnifiedCalendar";
import { ManualBlockDialog } from "@/components/ManualBlockDialog";
import { BlockDrawer, ReservationDrawer } from "@/components/ReservationDrawer";

export const metadata = { title: "Calendar" };

type SP = { v?: string; d?: string; p?: string; c?: string; r?: string; b?: string };

export default async function CalendarPage({ searchParams }: { searchParams: Promise<SP> }) {
  const ctx = await requirePage("reservation:read");
  const { locale, m } = await getT();
  const sp = await searchParams;
  const today = todayIn(ctx.orgTimezone);
  const view = sp.v === "week" || sp.v === "list" ? sp.v : "month";
  const anchor = sp.d && isISODate(sp.d) ? sp.d : today;
  const range = view === "week" ? weekRange(startOfWeek(anchor)) : monthRange(anchor);
  const prev = view === "week" ? addDays(range.from, -7) : addMonths(range.from, -1);
  const next = view === "week" ? addDays(range.from, 7) : addMonths(range.from, 1);

  const data = await calendarData(ctx, { from: range.from, to: range.to, propertyId: sp.p, channel: sp.c });
  const allProps = await prisma.property.findMany({ where: { organizationId: ctx.organizationId, status: "ACTIVE" }, select: { id: true, name: true }, orderBy: { name: "asc" } });

  const qs = (o: Partial<SP>) => {
    const p = new URLSearchParams();
    const merged = { v: view, d: anchor, p: sp.p, c: sp.c, ...o };
    for (const [k, val] of Object.entries(merged)) if (val) p.set(k, val);
    return "?" + p.toString();
  };
  const linkBase = qs({}) + "&";
  const closeHref = qs({});
  const title = view === "week" ? `${fmtDate(locale, range.from, { day: "2-digit", month: "short" })} – ${fmtDate(locale, addDays(range.to, -1), { day: "2-digit", month: "short", year: "numeric" })}` : fmtDate(locale, range.from, { month: "long", year: "numeric" });
  const viewTab = (v: string, label: string) => (
    <Link href={qs({ v })} aria-current={view === v ? "page" : undefined} className={cx("rounded-md px-3 py-1.5 text-sm font-medium", view === v ? "bg-ink text-white" : "text-muted hover:bg-subtle")}>{label}</Link>
  );

  return (
    <>
      <PageHeader title={m.calendar.title} lead={m.calendar.lead} actions={can(ctx.role, "block:write") && allProps.length > 0 && <ManualBlockDialog m={m} properties={allProps} defaultProperty={sp.p} today={today} />} />

      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            <Link href={qs({ d: prev })} className={buttonClass("secondary", true)} aria-label={m.common.previous}>←</Link>
            <Link href={qs({ d: today })} className={buttonClass("secondary", true)}>{m.common.today}</Link>
            <Link href={qs({ d: next })} className={buttonClass("secondary", true)} aria-label={m.common.next}>→</Link>
          </div>
          <h2 className="min-w-44 font-heading text-lg font-semibold capitalize tracking-tight">{title}</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <nav className="flex gap-1 rounded-lg border border-line bg-surface p-1" aria-label={m.common.show}>
            {viewTab("month", m.calendar.month)}
            {viewTab("week", m.calendar.week)}
            {viewTab("list", m.calendar.list)}
          </nav>
          <form className="flex flex-wrap gap-2">
            <input type="hidden" name="v" value={view} />
            <input type="hidden" name="d" value={anchor} />
            <select name="p" defaultValue={sp.p ?? ""} aria-label={m.common.property} className={inputClass + " !h-9 !w-auto"}>
              <option value="">{m.common.all} · {m.nav.properties}</option>
              {allProps.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select name="c" defaultValue={sp.c ?? ""} aria-label={m.common.channel} className={inputClass + " !h-9 !w-auto"}>
              <option value="">{m.common.all} · {m.common.channel}</option>
              <option value="AIRBNB">{m.channels.AIRBNB}</option>
              <option value="BOOKING">{m.channels.BOOKING}</option>
              <option value="MANUAL">{m.channels.MANUAL}</option>
            </select>
            <button className={buttonClass("secondary", true) + " !h-9"}>{m.common.apply}</button>
          </form>
        </div>
      </div>

      <CalendarLegend m={m} />

      {data.properties.length === 0 ? (
        <p className="rounded-xl border border-line bg-surface p-5 text-sm text-muted">{m.calendar.noProperties}</p>
      ) : view === "list" ? (
        <CalendarList m={m} locale={locale} properties={data.properties} items={data.items} linkBase={linkBase} />
      ) : (
        <>
          <div className="hidden sm:block"><UnifiedCalendar m={m} locale={locale} from={range.from} to={range.to} today={today} properties={data.properties} items={data.items} linkBase={linkBase} /></div>
          <div className="sm:hidden"><CalendarList m={m} locale={locale} properties={data.properties} items={data.items} linkBase={linkBase} /></div>
        </>
      )}

      {sp.r && <ReservationDrawer ctx={ctx} id={sp.r} closeHref={closeHref} />}
      {sp.b && <BlockDrawer ctx={ctx} id={sp.b} closeHref={closeHref} />}
    </>
  );
}
