import Link from "next/link";
import { can } from "@/lib/auth/rbac";
import type { Ctx } from "@/lib/auth/session";
import { getT } from "@/lib/i18n/server";
import { fill, fmtDate, fmtDateTime, fmtMoney } from "@/lib/i18n/format";
import { nightsBetween, toISODate } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { getReservation } from "@/modules/reservations/service";
import { isUuid } from "@/modules/properties/service";
import { ActionForm, SubmitButton } from "./client";
import { DrawerMotion } from "./Motion";
import { ChannelBadge, Field, inputClass, Notice, Pill } from "./ui";
import { deleteBlockAction, updateReservationAction } from "@/app/actions";

function Shell({ title, closeHref, children }: { title: string; closeHref: string; children: React.ReactNode }) {
  return (
    <DrawerMotion>
      <div className="fixed inset-0 z-40">
        <Link href={closeHref} scroll={false} aria-label="×" data-backdrop className="absolute inset-0 bg-ink/35" />
        <aside role="dialog" aria-modal="true" aria-label={title} data-panel className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col overflow-y-auto bg-surface shadow-2xl">
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-surface px-5 py-4">
            <h2 className="font-heading text-lg font-semibold">{title}</h2>
            <Link href={closeHref} scroll={false} className="grid size-9 place-items-center rounded-lg text-xl transition-transform hover:bg-subtle active:scale-95" aria-label="×">×</Link>
          </div>
          <div data-panel-body className="space-y-5 p-5">{children}</div>
        </aside>
      </div>
    </DrawerMotion>
  );
}

export async function ReservationDrawer({ ctx, id, closeHref }: { ctx: Ctx; id: string; closeHref: string }) {
  const { locale, m } = await getT();
  let r;
  try { r = await getReservation(ctx, id); } catch { return null; }
  const start = toISODate(r.checkInDate), end = toISODate(r.checkOutDate);
  const canEdit = can(ctx.role, "reservation:write");
  return (
    <Shell title={m.states[r.status]} closeHref={closeHref}>
      <div className="flex flex-wrap items-center gap-2">
        <ChannelBadge source={r.sourceChannel} state={r.status} m={m} />
        {r.status === "CANCELLED" && <Pill tone="bad">✕ {m.states.CANCELLED}</Pill>}
        {r.isEcho && <Pill tone="info">↺ {m.reservations.echo}</Pill>}
        {r.missingCount > 0 && r.status !== "CANCELLED" && <Pill tone="warn">▲ {fill(m.reservations.missing, { n: r.missingCount })}</Pill>}
      </div>
      <dl className="grid grid-cols-2 gap-4 rounded-xl border border-line p-4 text-sm">
        <div className="col-span-2"><dt className="text-xs text-muted">{m.common.property}</dt><dd className="font-medium"><Link className="hover:underline" href={`/dashboard/imoveis/${r.property.id}`}>{r.property.name}</Link></dd></div>
        <div><dt className="text-xs text-muted">{m.calendar.checkin}</dt><dd className="font-medium tabular-nums">{fmtDate(locale, start, { weekday: "short", day: "2-digit", month: "short", year: "numeric" })}</dd></div>
        <div><dt className="text-xs text-muted">{m.calendar.checkout}</dt><dd className="font-medium tabular-nums">{fmtDate(locale, end, { weekday: "short", day: "2-digit", month: "short", year: "numeric" })}</dd></div>
        <div><dt className="text-xs text-muted">{m.common.nights}</dt><dd className="font-medium tabular-nums">{nightsBetween(start, end)}</dd></div>
        <div><dt className="text-xs text-muted">{m.reservations.amount}</dt><dd className="font-medium tabular-nums">{r.totalAmount ? fmtMoney(locale, r.totalAmount.toString(), r.currency ?? ctx.currency) : "—"}</dd></div>
        {r.cancelReason && <div className="col-span-2"><dt className="text-xs text-muted">{m.states.CANCELLED}</dt><dd>{m.reservations.cancelReasons[r.cancelReason] ?? r.cancelReason}</dd></div>}
      </dl>

      {canEdit && (
        <ActionForm action={updateReservationAction} className="space-y-3">
          <input type="hidden" name="id" value={r.id} />
          <Field label={`${m.reservations.guest} (${m.common.optional})`} htmlFor="d-guest"><input id="d-guest" name="guestName" defaultValue={r.guestName ?? ""} maxLength={120} className={inputClass} /></Field>
          <Field label={`${m.reservations.amount} (${ctx.currency})`} htmlFor="d-amount"><input id="d-amount" name="totalAmount" inputMode="decimal" defaultValue={r.totalAmount?.toString() ?? ""} placeholder="0.00" className={inputClass} /></Field>
          <Field label={m.reservations.notes} htmlFor="d-notes"><textarea id="d-notes" name="notes" defaultValue={r.notes ?? ""} maxLength={2000} rows={3} className={inputClass + " h-auto py-2"} /></Field>
          <p className="text-xs text-muted">{m.reservations.manualOnly}</p>
          <SubmitButton small>{m.common.save}</SubmitButton>
        </ActionForm>
      )}

      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{m.reservations.history}</h3>
        <ol className="space-y-2 border-l border-line pl-4 text-sm">
          {r.changes.map((c) => {
            const a = c.after as { checkIn?: string; checkOut?: string } | null;
            return (
              <li key={c.id} className="relative">
                <span aria-hidden className="absolute -left-[21px] top-1.5 size-2 rounded-full bg-ink" />
                <span className="font-medium">{m.reservations.changeKinds[c.kind] ?? c.kind}</span>
                {a?.checkIn && <span className="text-muted tabular-nums"> · {fmtDate(locale, a.checkIn, { day: "2-digit", month: "short" })} → {fmtDate(locale, a.checkOut!, { day: "2-digit", month: "short" })}</span>}
                <span className="block text-xs text-muted">{fmtDateTime(locale, c.createdAt, r.property.timezone)}</span>
              </li>
            );
          })}
        </ol>
      </section>
      <p className="text-xs text-muted">{m.reservations.externalRefs}: {r.externalRefs.map((x) => `${x.provider}${x.channelListing ? " · " + m.channels[x.channelListing.channel] : ""}`).join(", ") || "—"}</p>
    </Shell>
  );
}

export async function BlockDrawer({ ctx, id, closeHref }: { ctx: Ctx; id: string; closeHref: string }) {
  const { locale, m } = await getT();
  if (!isUuid(id)) return null;
  const b = await prisma.availabilityBlock.findFirst({ where: { id, organizationId: ctx.organizationId, deletedAt: null }, include: { property: { select: { name: true } } } });
  if (!b) return null;
  const start = toISODate(b.startDate), end = toISODate(b.endDate);
  return (
    <Shell title={m.channels.MANUAL} closeHref={closeHref}>
      <dl className="grid grid-cols-2 gap-4 rounded-xl border border-line p-4 text-sm">
        <div className="col-span-2"><dt className="text-xs text-muted">{m.common.property}</dt><dd className="font-medium">{b.property.name}</dd></div>
        <div><dt className="text-xs text-muted">{m.calendar.start}</dt><dd className="font-medium tabular-nums">{fmtDate(locale, start)}</dd></div>
        <div><dt className="text-xs text-muted">{m.calendar.end}</dt><dd className="font-medium tabular-nums">{fmtDate(locale, end)}</dd></div>
        <div className="col-span-2"><dt className="text-xs text-muted">{m.calendar.reason}</dt><dd>{b.reason ?? "—"}</dd></div>
      </dl>
      <Notice>{m.calendar.blockHint}</Notice>
      {can(ctx.role, "block:write") && (
        <ActionForm action={deleteBlockAction} confirm={m.calendar.removeBlockConfirm}>
          <input type="hidden" name="id" value={b.id} />
          <SubmitButton variant="danger">{m.calendar.removeBlock}</SubmitButton>
        </ActionForm>
      )}
    </Shell>
  );
}
