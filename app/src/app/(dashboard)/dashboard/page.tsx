import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { getT } from "@/lib/i18n/server";
import { fill, fmtAgo, fmtDate, fmtNumber } from "@/lib/i18n/format";
import { prisma } from "@/lib/prisma";
import { addDays, eachNight, fromISODate, toISODate, todayIn } from "@/lib/dates";
import { ButtonLink, Card, ChannelBadge, Empty, Notice, PageHeader, Pill, Stat } from "@/components/ui";
import { IssueList } from "@/components/IssueList";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const ctx = await requireUser();
  const { locale, m } = await getT();
  const sp = await searchParams;
  const today = todayIn(ctx.orgTimezone);
  const in30 = addDays(today, 30), in14 = addDays(today, 14);

  const [properties, listings, upcoming, runs, conflicts] = await Promise.all([
    prisma.property.findMany({ where: { organizationId: ctx.organizationId, status: "ACTIVE" }, select: { id: true, name: true } }),
    prisma.channelListing.findMany({ where: { organizationId: ctx.organizationId, active: true, property: { status: "ACTIVE" } }, select: { status: true, icalImportUrlEncrypted: true, lastSuccessfulSyncAt: true } }),
    prisma.reservation.findMany({
      where: { organizationId: ctx.organizationId, status: { in: ["ACTIVE", "UNKNOWN_BLOCK"] }, isEcho: false, property: { status: "ACTIVE" }, checkOutDate: { gt: fromISODate(today) }, checkInDate: { lt: fromISODate(in30) } },
      select: { id: true, propertyId: true, sourceChannel: true, status: true, checkInDate: true, checkOutDate: true, guestName: true, property: { select: { name: true } } },
      orderBy: { checkInDate: "asc" },
    }),
    prisma.syncRun.findMany({ where: { organizationId: ctx.organizationId }, orderBy: { startedAt: "desc" }, take: 6, include: { property: { select: { name: true } }, channelListing: { select: { channel: true } } } }),
    prisma.syncIssue.count({ where: { organizationId: ctx.organizationId, type: "CONFLICT", resolvedAt: null } }),
  ]);

  // Ocupação: noites com reserva/indisponibilidade de canal nas próximas 30 noites (união por imóvel).
  const nights = new Map<string, Set<string>>();
  for (const r of upcoming) {
    const set = nights.get(r.propertyId) ?? new Set<string>();
    for (const n of eachNight(toISODate(r.checkInDate), toISODate(r.checkOutDate))) if (n >= today && n < in30) set.add(n);
    nights.set(r.propertyId, set);
  }
  const occupied = [...nights.values()].reduce((s, v) => s + v.size, 0);
  const occupancy = properties.length ? occupied / (properties.length * 30) : 0;
  const configured = listings.filter((l) => l.icalImportUrlEncrypted);
  const healthy = configured.filter((l) => l.status === "HEALTHY").length;
  const lastSuccess = configured.map((l) => l.lastSuccessfulSyncAt?.getTime() ?? 0).sort((a, b) => a - b)[0];

  const checkins = upcoming.filter((r) => toISODate(r.checkInDate) >= today && toISODate(r.checkInDate) < in14).slice(0, 8);
  const checkouts = [...upcoming].filter((r) => toISODate(r.checkOutDate) >= today && toISODate(r.checkOutDate) <= in14).sort((a, b) => a.checkOutDate.getTime() - b.checkOutDate.getTime()).slice(0, 8);

  if (properties.length === 0) {
    return (
      <>
        <PageHeader title={fill(m.dashboard.hello, { name: ctx.name.split(" ")[0] })} lead={m.dashboard.lead} />
        {sp.denied && <Notice tone="warn">{m.dashboard.denied}</Notice>}
        <Empty title={m.dashboard.emptyTitle}>
          <p>{m.dashboard.emptyLead}</p>
          <div className="mt-5"><ButtonLink href="/dashboard/imoveis?novo=1">{m.properties.add}</ButtonLink></div>
        </Empty>
      </>
    );
  }

  const Row = ({ r, date }: { r: (typeof upcoming)[number]; date: Date }) => (
    <li className="flex items-center justify-between gap-3 py-2.5">
      <div className="min-w-0">
        <Link href={`/dashboard/reservas?r=${r.id}`} className="block truncate text-sm font-medium hover:underline">{r.property.name}</Link>
        <p className="text-xs text-muted">{r.guestName ?? m.states[r.status]}</p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <ChannelBadge source={r.sourceChannel} state={r.status} m={m} />
        <time className="w-20 text-right text-sm tabular-nums">{fmtDate(locale, toISODate(date), { day: "2-digit", month: "short" })}</time>
      </div>
    </li>
  );

  return (
    <>
      <PageHeader title={fill(m.dashboard.hello, { name: ctx.name.split(" ")[0] })} lead={m.dashboard.lead} actions={<ButtonLink href="/dashboard/calendario" variant="secondary">{m.nav.calendar}</ButtonLink>} />
      {sp.denied && <Notice tone="warn">{m.dashboard.denied}</Notice>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <Stat label={m.dashboard.activeProperties} value={properties.length} count={properties.length} />
        <Stat label={m.dashboard.occupancy} count={Math.round(occupancy * 100)} suffix={locale === "en" ? "%" : " %"} value={fmtNumber(locale, occupancy, { style: "percent", maximumFractionDigits: 0 })} sub={`${occupied} / ${properties.length * 30} ${m.common.nights}`} />
        <Stat label={m.dashboard.conflicts} value={conflicts} count={conflicts} tone={conflicts ? "bad" : undefined} />
        <Stat label={m.dashboard.syncHealth} value={`${healthy}/${configured.length}`} tone={configured.length && healthy < configured.length ? "warn" : undefined} sub={`${m.properties.lastSync}: ${fmtAgo(m, lastSuccess ? new Date(lastSuccess) : null)}`} />
      </div>
      <Notice tone="info">{m.dashboard.icalNotice}</Notice>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card title={m.dashboard.nextCheckins}>
          {checkins.length ? <ul className="-my-2.5 divide-y divide-line">{checkins.map((r) => <Row key={r.id} r={r} date={r.checkInDate} />)}</ul> : <p className="text-sm text-muted">{m.dashboard.noCheckins}</p>}
        </Card>
        <Card title={m.dashboard.nextCheckouts}>
          {checkouts.length ? <ul className="-my-2.5 divide-y divide-line">{checkouts.map((r) => <Row key={r.id} r={r} date={r.checkOutDate} />)}</ul> : <p className="text-sm text-muted">{m.dashboard.noCheckouts}</p>}
        </Card>
        <Card title={m.dashboard.issues} actions={<Link href="/dashboard/integracoes" className="text-xs font-medium underline underline-offset-4">{m.common.viewAll}</Link>}>
          <IssueList organizationId={ctx.organizationId} limit={5} compact />
        </Card>
      </div>
      <Card title={m.dashboard.recentSyncs} pad={false}>
        {runs.length === 0 ? <p className="p-5 text-sm text-muted">{m.dashboard.noSyncs}</p> : (
          <ul className="divide-y divide-line">
            {runs.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
                <span className="flex min-w-0 items-center gap-2">
                  {r.channelListing && <ChannelBadge source={r.channelListing.channel} m={m} />}
                  <span className="truncate">{r.property.name}</span>
                </span>
                <span className="flex items-center gap-3 text-xs text-muted">
                  {r.status === "SUCCESS" ? <Pill tone="ok">✓ OK</Pill> : r.status === "FAILED" ? <Pill tone="bad">✕ {(m.errors as Record<string, string>)[r.errorCode ?? ""] ? r.errorCode : "ERROR"}</Pill> : <Pill>{r.status}</Pill>}
                  <time>{fmtAgo(m, r.startedAt)}</time>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
