import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { getT } from "@/lib/i18n/server";
import { fmtAgo } from "@/lib/i18n/format";
import { getRequestMeta } from "@/lib/request";
import { audit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { Card, ChannelBadge, Notice, PageHeader, Pill, SyncStatusBadge, Table, buttonClass } from "@/components/ui";
import { adminSyncAllAction } from "@/app/actions";

export const metadata = { title: "Operations" };

/** Suporte técnico: separado, só para administradores da plataforma, cada acesso auditado. Sem dados de hóspedes. */
export default async function AdminOpsPage() {
  const ctx = await requireUser();
  if (!ctx.isPlatformAdmin) notFound();
  const { m } = await getT();
  const { ipAddress } = await getRequestMeta();
  await audit({ actorUserId: ctx.userId, action: "admin.operations.view", ipAddress });

  const [orgs, runs, failing] = await Promise.all([
    prisma.organization.findMany({ select: { id: true, name: true, _count: { select: { properties: true, memberships: true } } }, orderBy: { name: "asc" } }),
    prisma.syncRun.findMany({ orderBy: { startedAt: "desc" }, take: 25, include: { property: { select: { name: true } }, channelListing: { select: { channel: true } } } }),
    prisma.channelListing.findMany({ where: { status: { in: ["ERROR", "DEGRADED"] } }, include: { property: { select: { name: true } } }, take: 50 }),
  ]);

  return (
    <>
      <PageHeader title={m.admin.title} lead={m.admin.lead} actions={<form action={adminSyncAllAction}><button className={buttonClass("secondary")}>↻ {m.integrations.syncAll}</button></form>} />
      <Notice tone="warn">{m.admin.lead}</Notice>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card title={m.admin.orgs} pad={false}>
          <Table head={["", m.nav.properties, m.nav.team]}>
            {orgs.map((o) => <tr key={o.id}><td className="px-4 py-2.5 font-medium">{o.name}</td><td className="px-4 py-2.5 tabular-nums">{o._count.properties}</td><td className="px-4 py-2.5 tabular-nums">{o._count.memberships}</td></tr>)}
          </Table>
        </Card>
        <Card title={m.admin.failing} pad={false}>
          {failing.length === 0 ? <p className="p-5 text-sm text-muted">—</p> : (
            <Table head={[m.common.property, m.common.channel, m.common.status, ""]}>
              {failing.map((l) => <tr key={l.id}><td className="px-4 py-2.5">{l.property.name}</td><td className="px-4 py-2.5"><ChannelBadge source={l.channel} m={m} /></td><td className="px-4 py-2.5"><SyncStatusBadge status={l.status} m={m} /></td><td className="px-4 py-2.5 text-xs">{l.lastErrorCode} · {l.icalImportHost}</td></tr>)}
            </Table>
          )}
        </Card>
      </div>
      <Card title={m.admin.runs} pad={false}>
        <Table head={[m.properties.runs.started, m.common.property, m.common.channel, m.properties.runs.result, m.properties.runs.duration]}>
          {runs.map((r) => {
            const s = (r.stats ?? {}) as { durationMs?: number };
            return (
              <tr key={r.id}>
                <td className="px-4 py-2.5 whitespace-nowrap">{fmtAgo(m, r.startedAt)}</td>
                <td className="px-4 py-2.5">{r.property.name}</td>
                <td className="px-4 py-2.5">{r.channelListing ? <ChannelBadge source={r.channelListing.channel} m={m} /> : "—"}</td>
                <td className="px-4 py-2.5">{r.status === "SUCCESS" ? <Pill tone="ok">✓ OK</Pill> : <Pill tone={r.status === "FAILED" ? "bad" : "neutral"}>{r.errorCode ?? r.status}</Pill>}</td>
                <td className="px-4 py-2.5 tabular-nums">{s.durationMs !== undefined ? `${(s.durationMs / 1000).toFixed(1)} s` : "—"}</td>
              </tr>
            );
          })}
        </Table>
      </Card>
    </>
  );
}
