import Link from "next/link";
import { requirePage } from "@/lib/auth/session";
import { can } from "@/lib/auth/rbac";
import { getT } from "@/lib/i18n/server";
import { fill, fmtAgo } from "@/lib/i18n/format";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { ActionForm, SubmitButton } from "@/components/client";
import { Card, ChannelBadge, Notice, PageHeader, Pill, SyncStatusBadge, Table, cx } from "@/components/ui";
import { IssueList } from "@/components/IssueList";
import { syncAllAction } from "@/app/actions";

export const metadata = { title: "Integrations" };

export default async function IntegrationsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const ctx = await requirePage("property:read");
  const { m } = await getT();
  const tab = (await searchParams).tab === "api" ? "api" : "ical";
  const listings = await prisma.channelListing.findMany({
    where: { organizationId: ctx.organizationId, property: { status: { not: "ARCHIVED" } } },
    include: { property: { select: { id: true, name: true, syncMode: true } } },
    orderBy: [{ property: { name: "asc" } }, { channel: "asc" }],
  });

  const tabLink = (t: string, label: string, extra?: React.ReactNode) => (
    <Link href={`?tab=${t}`} role="tab" aria-selected={tab === t} className={cx("flex items-center gap-2 border-b-2 px-1 pb-2.5 text-sm font-medium", tab === t ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink")}>{label}{extra}</Link>
  );

  return (
    <>
      <PageHeader title={m.integrations.title} lead={m.integrations.lead} actions={can(ctx.role, "sync:run") && tab === "ical" && (
        <ActionForm action={syncAllAction}><SubmitButton variant="secondary" pendingLabel={m.common.loading}>↻ {m.integrations.syncAll}</SubmitButton></ActionForm>
      )} />
      <div role="tablist" className="flex gap-6 border-b border-line">
        {tabLink("ical", m.integrations.ical, <Pill tone="ok">● {m.propertyStatus.ACTIVE}</Pill>)}
        {tabLink("api", m.integrations.api, <Pill>{m.integrations.unavailable}</Pill>)}
      </div>

      {tab === "ical" ? (
        <>
          <Notice>{m.integrations.icalLead} {fill(m.integrations.interval, { n: env.SYNC_INTERVAL_MINUTES })} {m.dashboard.icalNotice}</Notice>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
            <Card title={m.properties.listings} pad={false}>
              <Table head={[m.common.property, m.common.channel, m.common.status, m.properties.lastSync, m.properties.lastAttempt, ""]}>
                {listings.map((l) => (
                  <tr key={l.id}>
                    <td className="px-4 py-2.5"><Link href={`/dashboard/imoveis/${l.property.id}`} className="font-medium hover:underline">{l.property.name}</Link></td>
                    <td className="px-4 py-2.5"><ChannelBadge source={l.channel} m={m} /></td>
                    <td className="px-4 py-2.5"><SyncStatusBadge status={l.status} m={m} /></td>
                    <td className="px-4 py-2.5 whitespace-nowrap">{fmtAgo(m, l.lastSuccessfulSyncAt)}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap">{fmtAgo(m, l.lastAttemptAt)}</td>
                    <td className="px-4 py-2.5 text-xs text-bad">{l.lastErrorCode ? (m.errors as Record<string, string>)[l.lastErrorCode] ?? l.lastErrorCode : ""}</td>
                  </tr>
                ))}
              </Table>
              {listings.length === 0 && <p className="p-5 text-sm text-muted">{m.properties.noChannels}</p>}
            </Card>
            <Card title={m.integrations.issues}>
              <IssueList organizationId={ctx.organizationId} canResolve={can(ctx.role, "sync:run")} />
            </Card>
          </div>
        </>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
          <Card title={m.integrations.api}>
            <p className="text-sm text-[#2c3238]">{m.integrations.apiLead}</p>
            <ol className="mt-5 space-y-3 text-sm">
              {m.integrations.apiSteps.map((s, i) => (
                <li key={i} className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full border border-line text-xs font-semibold">{i + 1}</span><span className="pt-0.5">{s}</span></li>
              ))}
            </ol>
          </Card>
          <Card title={m.properties.provider}>
            <ul className="space-y-2 text-sm">
              {[...new Map(listings.map((l) => [l.property.id, l.property])).values()].map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-2"><span className="truncate">{p.name}</span><Pill>{p.syncMode === "ICAL" ? "iCal" : "API"}</Pill></li>
              ))}
            </ul>
          </Card>
        </div>
      )}
    </>
  );
}
