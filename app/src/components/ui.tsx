import Link from "next/link";
import type { ReactNode } from "react";
import type { Messages } from "@/lib/i18n/messages";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export function PageHeader({ title, lead, actions }: { title: string; lead?: string; actions?: ReactNode }) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1.5 min-w-0">
        <h1 className="font-heading text-[28px] leading-tight font-bold tracking-tight sm:text-3xl">{title}</h1>
        {lead && <p className="text-sm text-muted max-w-2xl">{lead}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function Card({ title, children, className, actions, pad = true, ...rest }: { title?: ReactNode; children: ReactNode; className?: string; actions?: ReactNode; pad?: boolean; "data-card"?: boolean }) {
  return (
    <section {...rest} className={cx("rounded-xl border border-line bg-surface", className)}>
      {(title || actions) && (
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <h2 className="font-heading text-[15px] font-semibold tracking-tight">{title}</h2>
          {actions}
        </div>
      )}
      <div className={pad ? "p-5" : ""}>{children}</div>
    </section>
  );
}

const btn = {
  base: "inline-flex items-center justify-center gap-2 rounded-lg text-sm font-medium transition-[background-color,transform,box-shadow] duration-150 ease-out active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap",
  primary: "bg-ink text-white hover:bg-[#2a2e33] h-10 px-4",
  secondary: "bg-surface text-ink border border-line hover:bg-subtle h-10 px-4",
  ghost: "text-ink hover:bg-subtle h-9 px-3",
  danger: "bg-surface text-bad border border-[#ecc8c8] hover:bg-[#fbeeee] h-10 px-4",
  sm: "!h-8 !px-3 text-[13px]",
};
export type BtnVariant = "primary" | "secondary" | "ghost" | "danger";
export const buttonClass = (v: BtnVariant = "primary", small = false) => cx(btn.base, btn[v], small && btn.sm);

export function ButtonLink({ href, children, variant = "primary", small }: { href: string; children: ReactNode; variant?: BtnVariant; small?: boolean }) {
  return <Link href={href} className={buttonClass(variant, small)}>{children}</Link>;
}

export const inputClass = "h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm placeholder:text-[#9aa1aa] focus-visible:outline-2 focus-visible:outline-focus aria-[invalid=true]:border-bad";
export const labelClass = "text-[13px] font-medium text-ink";

export function Field({ label, hint, children, htmlFor }: { label: string; hint?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="space-y-1.5">
      <label className={labelClass} htmlFor={htmlFor}>{label}</label>
      {children}
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}

/* Status com ícone + texto (nunca só cor). */
const STATUS_STYLE: Record<string, { cls: string; icon: string }> = {
  HEALTHY: { cls: "text-ok bg-[#e8f4ee] border-[#cfe6da]", icon: "●" },
  DEGRADED: { cls: "text-warn bg-[#fbf3e6] border-[#efdcbc]", icon: "▲" },
  ERROR: { cls: "text-bad bg-[#fbeeee] border-[#efcfcf]", icon: "✕" },
  NOT_CONFIGURED: { cls: "text-muted bg-subtle border-line", icon: "○" },
  MIGRATING: { cls: "text-focus bg-[#edf1fb] border-[#d3ddf4]", icon: "↻" },
  DISABLED: { cls: "text-muted bg-subtle border-line", icon: "–" },
};

export function SyncStatusBadge({ status, m }: { status: string; m: Messages }) {
  const s = STATUS_STYLE[status] ?? STATUS_STYLE.NOT_CONFIGURED;
  return (
    <span className={cx("inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium", s.cls)}>
      <span aria-hidden className="text-[9px] leading-none">{s.icon}</span>
      {m.integrationStatus[status as keyof Messages["integrationStatus"]] ?? status}
    </span>
  );
}

/* Origem por texto + marcador de padrão (igual às barras do calendário). */
export function ChannelBadge({ source, m, state }: { source: string; m: Messages; state?: string }) {
  const swatch = source === "AIRBNB" ? "bar-airbnb" : source === "BOOKING" ? "bar-booking" : source === "MANUAL" ? "bar-manual" : "bar-unknown";
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-1.5 py-0.5 text-xs font-medium whitespace-nowrap">
      <span aria-hidden className={cx("size-2.5 rounded-[3px]", state === "UNKNOWN_BLOCK" ? "bar-block-channel" : swatch)} />
      {m.channels[source as keyof Messages["channels"]] ?? source}
    </span>
  );
}

export function Pill({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "bad" | "warn" | "ok" | "info" }) {
  const t = { neutral: "bg-subtle text-muted border-line", bad: "bg-[#fbeeee] text-bad border-[#efcfcf]", warn: "bg-[#fbf3e6] text-warn border-[#efdcbc]", ok: "bg-[#e8f4ee] text-ok border-[#cfe6da]", info: "bg-[#edf1fb] text-focus border-[#d3ddf4]" }[tone];
  return <span className={cx("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap", t)}>{children}</span>;
}

export function Notice({ children, tone = "info", title }: { children: ReactNode; tone?: "info" | "warn" | "bad" | "ok"; title?: string }) {
  const t = { info: "border-[#d3ddf4] bg-[#f3f6fd]", warn: "border-[#efdcbc] bg-[#fdf8ef]", bad: "border-[#efcfcf] bg-[#fdf3f3]", ok: "border-[#cfe6da] bg-[#f1f8f4]" }[tone];
  const icon = { info: "i", warn: "!", bad: "✕", ok: "✓" }[tone];
  return (
    <div role={tone === "bad" ? "alert" : "status"} className={cx("flex gap-3 rounded-xl border px-4 py-3 text-sm", t)}>
      <span aria-hidden className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-ink text-[11px] font-bold text-white">{icon}</span>
      <div className="space-y-0.5">
        {title && <p className="font-medium">{title}</p>}
        <div className="text-[#2c3238]">{children}</div>
      </div>
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-[#cfd4da] bg-surface px-6 py-12 text-center">
      <p className="font-heading text-lg font-semibold">{title}</p>
      {children && <div className="mx-auto mt-2 max-w-md text-sm text-muted">{children}</div>}
    </div>
  );
}

export function Stat({ label, value, sub, tone, count, suffix }: { label: string; value: ReactNode; sub?: ReactNode; tone?: "bad" | "ok" | "warn"; count?: number; suffix?: string }) {
  return (
    <div data-card className="rounded-xl border border-line bg-surface p-5 transition-shadow hover:shadow-[0_6px_24px_-12px_rgba(16,18,20,.25)]">
      <p className="text-[13px] text-muted">{label}</p>
      <p data-count={count} data-suffix={suffix} className={cx("mt-2 font-heading text-3xl font-bold tabular-nums tracking-tight", tone === "bad" && "text-bad", tone === "warn" && "text-warn")}>{value}</p>
      {sub && <p className="mt-1 text-xs text-muted">{sub}</p>}
    </div>
  );
}

export function Table({ head, children, empty }: { head: ReactNode[]; children: ReactNode; empty?: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
            {head.map((h, i) => <th key={i} scope="col" className="px-4 py-2.5 font-medium whitespace-nowrap">{h}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
      {empty}
    </div>
  );
}
