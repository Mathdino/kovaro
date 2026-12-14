import Link from "next/link";
import { requirePage } from "@/lib/auth/session";
import { can } from "@/lib/auth/rbac";
import { getT } from "@/lib/i18n/server";
import { fmtAgo } from "@/lib/i18n/format";
import { listProperties } from "@/modules/properties/service";
import { ButtonLink, Card, ChannelBadge, Empty, inputClass, PageHeader, Pill, SyncStatusBadge, buttonClass, cx } from "@/components/ui";
import { DialogButton } from "@/components/client";
import { PropertyForm } from "@/components/PropertyForm";
import { createPropertyAction } from "@/app/actions";

export const metadata = { title: "Properties" };

export default async function PropertiesPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; novo?: string }> }) {
  const ctx = await requirePage("property:read");
  const { m } = await getT();
  const sp = await searchParams;
  const rows = await listProperties(ctx, { q: sp.q?.slice(0, 80), status: sp.status });
  const canWrite = can(ctx.role, "property:write");

  const tab = (status: string | undefined, label: string) => (
    <Link href={status ? `?status=${status}` : "?"} aria-current={sp.status === status ? "page" : undefined}
      className={cx("rounded-md px-3 py-1.5 text-sm font-medium", sp.status === status ? "bg-ink text-white" : "text-muted hover:bg-subtle")}>{label}</Link>
  );

  return (
    <>
      <PageHeader
        title={m.properties.title}
        lead={m.properties.lead}
        actions={canWrite && (
          <DialogButton label={<>＋ {m.properties.add}</>} title={m.properties.add} defaultOpen={sp.novo === "1"}>
            <PropertyForm m={m} action={createPropertyAction} defaults={{ timezone: ctx.orgTimezone }} submitLabel={m.common.create} />
          </DialogButton>
        )}
      />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <nav className="flex gap-1 rounded-lg border border-line bg-surface p-1" aria-label={m.common.filter}>
          {tab(undefined, m.properties.filterAll)}
          {tab("ACTIVE", m.propertyStatus.ACTIVE)}
          {tab("INACTIVE", m.propertyStatus.INACTIVE)}
          {tab("ARCHIVED", m.properties.showArchived)}
        </nav>
        <form className="flex gap-2" role="search">
          {sp.status && <input type="hidden" name="status" value={sp.status} />}
          <input name="q" defaultValue={sp.q} placeholder={m.common.search} aria-label={m.common.search} className={inputClass + " sm:w-64"} />
          <button className={buttonClass("secondary")}>{m.common.filter}</button>
        </form>
      </div>

      {rows.length === 0 ? (
        <Empty title={m.properties.empty}>{canWrite && <p>{m.dashboard.emptyLead}</p>}</Empty>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {rows.map((p) => {
            const last = p.listings.map((l) => l.lastSuccessfulSyncAt?.getTime() ?? 0).filter(Boolean).sort((a, b) => a - b)[0];
            return (
              <Card key={p.id} className="flex flex-col transition-shadow hover:shadow-[0_8px_30px_-14px_rgba(16,18,20,.3)]" data-card>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link href={`/dashboard/imoveis/${p.id}`} className="block truncate font-heading text-lg font-semibold tracking-tight hover:underline">{p.name}</Link>
                    <p className="truncate text-xs text-muted">{[p.nickname, p.timezone].filter(Boolean).join(" · ")}</p>
                  </div>
                  {p.status !== "ACTIVE" && <Pill>{m.propertyStatus[p.status]}</Pill>}
                </div>
                <div className="mt-4 space-y-2">
                  {p.listings.length === 0 ? (
                    <p className="text-sm text-muted">{m.properties.noChannels}</p>
                  ) : p.listings.map((l) => (
                    <div key={l.id} className="flex items-center justify-between gap-2">
                      <ChannelBadge source={l.channel} m={m} />
                      <SyncStatusBadge status={l.status} m={m} />
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3 text-xs text-muted">
                  <span>{m.properties.lastSync}: <b className="font-medium text-ink">{fmtAgo(m, last ? new Date(last) : null)}</b></span>
                  {p._count.issues > 0 && <Pill tone="bad">▲ {p._count.issues}</Pill>}
                </div>
                <div className="mt-3"><ButtonLink href={`/dashboard/imoveis/${p.id}`} variant="secondary" small>{m.common.details}</ButtonLink></div>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
