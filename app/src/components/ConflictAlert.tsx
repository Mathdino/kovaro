import Link from "next/link";
import type { Locale, Messages } from "@/lib/i18n/messages";
import { fmtDate } from "@/lib/i18n/format";
import { ChannelBadge, Pill } from "./ui";
import { ActionForm, SubmitButton } from "./client";
import { resolveIssueAction } from "@/app/actions";

type Side = { source: string; start: string; end: string; kind: string; id: string };

/** Conflito de noites: alerta, nunca cancela nada automaticamente. */
export function ConflictAlert({ m, locale, propertyName, propertyId, a, b, nights, severity, compact, issueId }: { m: Messages; locale: Locale; propertyName: string; propertyId: string; a: Side; b: Side; nights: string[]; severity: string; compact?: boolean; issueId?: string }) {
  const d = (s: string) => fmtDate(locale, s, { day: "2-digit", month: "short" });
  const side = (x: Side) => (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <ChannelBadge source={x.source} m={m} />
      {x.kind === "RES" ? <Link href={`/dashboard/reservas?r=${x.id}`} className="tabular-nums underline underline-offset-2">{d(x.start)} → {d(x.end)}</Link> : <span className="tabular-nums">{d(x.start)} → {d(x.end)}</span>}
    </span>
  );
  return (
    <div role="alert" data-alert className="rounded-lg border border-[#efcfcf] bg-[#fdf3f3] p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-2 font-medium text-bad"><span aria-hidden>✕</span>{m.integrations.issueTypes.CONFLICT}</span>
        <Pill tone={severity === "CRITICAL" ? "bad" : "warn"}>{nights.length} {nights.length === 1 ? m.common.night : m.common.nights}</Pill>
      </div>
      <p className="mt-1 text-[13px]"><Link href={`/dashboard/imoveis/${propertyId}`} className="font-medium underline underline-offset-2">{propertyName}</Link></p>
      <div className="mt-2 flex flex-col gap-1.5 text-[13px]">{side(a)}{side(b)}</div>
      {!compact && issueId && (
        <ActionForm action={resolveIssueAction} className="mt-2"><input type="hidden" name="id" value={issueId} /><SubmitButton variant="secondary" small>{m.integrations.resolve}</SubmitButton></ActionForm>
      )}
    </div>
  );
}
