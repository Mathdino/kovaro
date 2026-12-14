import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePage } from "@/lib/auth/session";
import { can } from "@/lib/auth/rbac";
import { getT } from "@/lib/i18n/server";
import { fmtAgo, fmtDateTime } from "@/lib/i18n/format";
import { NotFoundError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { getProperty } from "@/modules/properties/service";
import { listingView } from "@/modules/properties/listings";
import { Card, ChannelBadge, Notice, PageHeader, Pill, Table } from "@/components/ui";
import { ActionForm, DialogButton, SubmitButton } from "@/components/client";
import { PropertyForm } from "@/components/PropertyForm";
import { ListingCard, NewListingForm } from "@/components/ListingIntegrationForm";
import { IssueList } from "@/components/IssueList";
import { setPropertyStatusAction, updatePropertyAction } from "@/app/actions";

export default async function PropertyDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  const ctx = await requirePage("property:read");
  const { locale, m } = await getT();
  const { id } = await params;
  const sp = await searchParams;
  let p;
  try { p = await getProperty(ctx, id); } catch (e) { if (e instanceof NotFoundError) notFound(); throw e; }
  const canWrite = can(ctx.role, "property:write");
  const runs = await prisma.syncRun.findMany({ where: { propertyId: p.id }, orderBy: { startedAt: "desc" }, take: 15, include: { channelListing: { select: { channel: true } } } });
  const listings = p.listings.map((l) => listingView(ctx, l));
  const missingChannels = (["AIRBNB", "BOOKING"] as const).filter((c) => !p.listings.some((l) => l.channel === c));

  return (
    <>
      <div className="text-sm"><Link href="/dashboard/imoveis" className="text-muted hover:text-ink">← {m.properties.title}</Link></div>
      <PageHeader
        title={p.name}
        lead={[p.nickname, p.timezone, p.address].filter(Boolean).join(" · ")}
        actions={canWrite && (
          <>
            <DialogButton label={m.common.edit} title={m.common.edit} variant="secondary">
              <PropertyForm m={m} action={updatePropertyAction} defaults={p} submitLabel={m.common.save} />
            </DialogButton>
            {p.status !== "ARCHIVED" && (
              <ActionForm action={setPropertyStatusAction}>
                <input type="hidden" name="id" value={p.id} />
                <input type="hidden" name="status" value={p.status === "ACTIVE" ? "INACTIVE" : "ACTIVE"} />
                <SubmitButton variant="secondary">{p.status === "ACTIVE" ? m.properties.deactivate : m.properties.activate}</SubmitButton>
              </ActionForm>
            )}
            <ActionForm action={setPropertyStatusAction} confirm={p.status === "ARCHIVED" ? undefined : m.properties.archivedNote}>
              <input type="hidden" name="id" value={p.id} />
              <input type="hidden" name="status" value={p.status === "ARCHIVED" ? "ACTIVE" : "ARCHIVED"} />
              <SubmitButton variant={p.status === "ARCHIVED" ? "secondary" : "danger"}>{p.status === "ARCHIVED" ? m.properties.unarchive : m.properties.archive}</SubmitButton>
            </ActionForm>
          </>
        )}
      />
      {sp.created && <Notice tone="ok">{m.properties.created}</Notice>}
      {p.status !== "ACTIVE" && <Notice tone="warn" title={m.propertyStatus[p.status]}>{m.properties.archivedNote}</Notice>}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-heading text-xl font-semibold tracking-tight">{m.properties.listings}</h2>
            {can(ctx.role, "listing:write") && missingChannels.length > 0 && (
              <DialogButton label={<>＋ {m.properties.addListing}</>} title={m.properties.addListing} small>
                <NewListingForm m={m} propertyId={p.id} channels={[...missingChannels]} />
              </DialogButton>
            )}
          </div>
          {listings.length === 0 && <Notice>{m.properties.noChannels}</Notice>}
          {listings.map((l) => <ListingCard key={l.id} l={l} m={m} locale={locale} tz={p.timezone} canWrite={can(ctx.role, "listing:write")} canSync={can(ctx.role, "sync:run")} />)}

          <Card title={m.properties.history} pad={false}>
            {runs.length === 0 ? <p className="p-5 text-sm text-muted">{m.properties.noRuns}</p> : (
              <Table head={[m.properties.runs.started, m.common.channel, m.properties.runs.result, m.properties.runs.read, m.properties.runs.changes, m.properties.runs.duration]}>
                {runs.map((r) => {
                  const s = (r.stats ?? {}) as { read?: number; inserted?: number; updated?: number; cancelled?: number; durationMs?: number };
                  return (
                    <tr key={r.id}>
                      <td className="px-4 py-2.5 whitespace-nowrap"><time>{fmtDateTime(locale, r.startedAt, p.timezone)}</time></td>
                      <td className="px-4 py-2.5">{r.channelListing ? <ChannelBadge source={r.channelListing.channel} m={m} /> : "—"}</td>
                      <td className="px-4 py-2.5">
                        {r.status === "SUCCESS" ? <Pill tone="ok">✓ OK</Pill> : r.status === "FAILED" ? <span title={(m.errors as Record<string, string>)[r.errorCode ?? ""]}><Pill tone="bad">✕ {r.errorCode}{r.httpStatus ? ` · ${r.httpStatus}` : ""}</Pill></span> : <Pill>{r.status}</Pill>}
                      </td>
                      <td className="px-4 py-2.5 tabular-nums">{s.read ?? "—"}</td>
                      <td className="px-4 py-2.5 tabular-nums">{s.read !== undefined ? `+${s.inserted ?? 0} ~${s.updated ?? 0} −${s.cancelled ?? 0}` : "—"}</td>
                      <td className="px-4 py-2.5 tabular-nums">{s.durationMs !== undefined ? `${(s.durationMs / 1000).toFixed(1)} s` : "—"}</td>
                    </tr>
                  );
                })}
              </Table>
            )}
          </Card>
        </div>

        <aside className="space-y-4">
          <Card title={m.properties.steps}>
            <ol className="space-y-3 text-sm">
              {[m.properties.step1, m.properties.step2, m.properties.step3].map((s, i) => (
                <li key={i} className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-ink text-xs font-semibold text-white">{i + 1}</span><span className="pt-0.5">{s}</span></li>
              ))}
            </ol>
            <p className="mt-4 rounded-lg bg-canvas p-3 text-xs text-muted">{m.properties.noDirect}</p>
          </Card>
          <Card title={m.properties.provider}>
            <p className="text-sm font-medium">{p.syncMode === "ICAL" ? m.properties.providerIcal : "API"}</p>
            <p className="mt-1 text-xs text-muted">{m.properties.providerApi}</p>
          </Card>
          <Card title={m.dashboard.issues}>
            <IssueList organizationId={ctx.organizationId} propertyId={p.id} canResolve={can(ctx.role, "sync:run")} />
          </Card>
          <p className="text-xs text-muted">{m.properties.lastSync}: {fmtAgo(m, listings.map((l) => l.lastSuccessfulSyncAt).filter(Boolean).sort()[0] ?? null)}</p>
        </aside>
      </div>
    </>
  );
}
