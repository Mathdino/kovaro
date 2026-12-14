import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getT } from "@/lib/i18n/server";
import { fmtAgo, fmtDate } from "@/lib/i18n/format";
import { ConflictAlert } from "./ConflictAlert";
import { ActionForm, SubmitButton } from "./client";
import { Pill } from "./ui";
import { resolveIssueAction } from "@/app/actions";

type Details = { channel?: string; errorCode?: string; failures?: number; nights?: string[]; a?: { source: string; start: string; end: string; kind: string; id: string }; b?: { source: string; start: string; end: string; kind: string; id: string } };

/** Alertas abertos (conflitos e falhas). Texto + ícone, nunca só cor. */
export async function IssueList({ organizationId, propertyId, limit = 50, compact, canResolve }: { organizationId: string; propertyId?: string; limit?: number; compact?: boolean; canResolve?: boolean }) {
  const { locale, m } = await getT();
  const issues = await prisma.syncIssue.findMany({
    where: { organizationId, resolvedAt: null, ...(propertyId ? { propertyId } : {}) },
    include: { property: { select: { id: true, name: true } } },
    orderBy: [{ severity: "desc" }, { updatedAt: "desc" }],
    take: limit,
  });
  if (!issues.length) return <p className="flex items-center gap-2 text-sm text-muted"><span aria-hidden className="text-ok">✓</span>{m.dashboard.noIssues}</p>;
  return (
    <ul className="space-y-2.5">
      {issues.map((i) => {
        const d = i.details as Details;
        if (i.type === "CONFLICT" && d.a && d.b) {
          return <li key={i.id}><ConflictAlert m={m} locale={locale} propertyName={i.property.name} propertyId={i.property.id} a={d.a} b={d.b} nights={d.nights ?? []} severity={i.severity} compact={compact} /></li>;
        }
        return (
          <li key={i.id} className="rounded-lg border border-[#efdcbc] bg-[#fdf8ef] p-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2 font-medium"><span aria-hidden className="text-warn">▲</span>{m.integrations.issueTypes[i.type]}</span>
              <Pill tone={i.severity === "CRITICAL" ? "bad" : "warn"}>{i.severity === "CRITICAL" ? "!" : "▲"} {i.severity}</Pill>
            </div>
            <p className="mt-1 text-[13px] text-[#4a5058]">
              <Link href={`/dashboard/imoveis/${i.property.id}`} className="underline underline-offset-2">{i.property.name}</Link>
              {d.channel ? ` · ${m.channels[d.channel as "AIRBNB"]}` : ""}
              {d.errorCode ? ` · ${(m.errors as Record<string, string>)[d.errorCode] ?? d.errorCode}` : ""}
              {i.type === "STALE_FEED" ? ` · ${m.properties.lastSync}: ${fmtAgo(m, (d as { lastSuccess?: string }).lastSuccess ?? null)}` : ""}
            </p>
            {!compact && <p className="mt-1 text-xs text-muted">{fmtDate(locale, i.updatedAt.toISOString().slice(0, 10))}</p>}
            {canResolve && !compact && (
              <ActionForm action={resolveIssueAction} className="mt-2"><input type="hidden" name="id" value={i.id} /><SubmitButton variant="secondary" small>{m.integrations.resolve}</SubmitButton></ActionForm>
            )}
          </li>
        );
      })}
    </ul>
  );
}
