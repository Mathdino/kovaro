import type { Locale, Messages } from "@/lib/i18n/messages";
import { fmtAgo, fmtDateTime } from "@/lib/i18n/format";
import type { ListingView } from "@/modules/properties/listings";
import { ActionForm, CopyField, SubmitButton } from "./client";
import { ChannelBadge, Field, inputClass, Pill, SyncStatusBadge } from "./ui";
import { createListingAction, deleteListingAction, listingToggleAction, rotateFeedAction, syncListingAction, updateListingUrlAction } from "@/app/actions";

export function NewListingForm({ m, propertyId, channels }: { m: Messages; propertyId: string; channels: ("AIRBNB" | "BOOKING")[] }) {
  return (
    <ActionForm action={createListingAction} className="space-y-4">
      <input type="hidden" name="propertyId" value={propertyId} />
      <Field label={m.common.channel} htmlFor="l-ch">
        <select id="l-ch" name="channel" className={inputClass} defaultValue={channels[0]}>
          {channels.map((c) => <option key={c} value={c}>{m.channels[c]}</option>)}
        </select>
      </Field>
      <Field label={m.properties.importUrl} hint={m.properties.importUrlHint} htmlFor="l-url">
        <input id="l-url" name="icalImportUrl" type="url" inputMode="url" placeholder="https://…/calendar.ics" className={inputClass} autoComplete="off" />
      </Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label={`${m.properties.label} (${m.common.optional})`} htmlFor="l-label"><input id="l-label" name="label" maxLength={80} className={inputClass} /></Field>
        <Field label={`${m.properties.externalId} (${m.common.optional})`} htmlFor="l-ext"><input id="l-ext" name="externalListingId" maxLength={80} className={inputClass} /></Field>
      </div>
      <SubmitButton>{m.common.create}</SubmitButton>
    </ActionForm>
  );
}

/** Um anúncio: status, entrada (mascarada), saída (link do feed), ações. */
export function ListingCard({ l, m, locale, tz, canWrite, canSync }: { l: ListingView; m: Messages; locale: Locale; tz: string; canWrite: boolean; canSync: boolean }) {
  const stale = l.lastSuccessfulSyncAt && Date.now() - new Date(l.lastSuccessfulSyncAt).getTime() > 3 * 3_600_000;
  return (
    <section data-card className="rounded-xl border border-line bg-surface">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
        <div className="flex items-center gap-2">
          <ChannelBadge source={l.channel} m={m} />
          {l.label && <span className="text-sm text-muted">{l.label}</span>}
        </div>
        <div className="flex items-center gap-2">
          {stale && <Pill tone="warn">▲ {m.calendar.stale}</Pill>}
          <SyncStatusBadge status={l.status} m={m} />
        </div>
      </header>
      <div className="grid grid-cols-1 gap-5 p-5 lg:grid-cols-2">
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">↓ {m.properties.importUrl}</p>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm">
            <dt className="text-muted">{m.properties.currentUrl}</dt><dd className="truncate font-mono text-xs leading-5">{l.importUrlMasked ?? "—"}</dd>
            <dt className="text-muted">{m.properties.lastSync}</dt><dd><time title={fmtDateTime(locale, l.lastSuccessfulSyncAt, tz)}>{fmtAgo(m, l.lastSuccessfulSyncAt)}</time></dd>
            <dt className="text-muted">{m.properties.lastAttempt}</dt><dd>{fmtAgo(m, l.lastAttemptAt)}</dd>
            <dt className="text-muted">{m.properties.lastChange}</dt><dd>{fmtAgo(m, l.lastChangedAt)}</dd>
            {l.lastEventCount !== null && (<><dt className="text-muted">{m.properties.runs.read}</dt><dd className="tabular-nums">{l.lastEventCount} {m.properties.events}</dd></>)}
          </dl>
          {l.lastErrorCode && (
            <p role="alert" className="flex gap-2 rounded-lg border border-[#efcfcf] bg-[#fdf3f3] p-2.5 text-[13px] text-bad">
              <span aria-hidden>✕</span>{(m.errors as Record<string, string>)[l.lastErrorCode] ?? l.lastErrorCode}{l.consecutiveFailures > 1 ? ` (${l.consecutiveFailures} ${m.properties.failures})` : ""}
            </p>
          )}
          {canWrite && (
            <details className="group">
              <summary className="cursor-pointer text-sm font-medium underline underline-offset-4">{m.properties.changeUrl}</summary>
              <ActionForm action={updateListingUrlAction} className="mt-3 space-y-2">
                <input type="hidden" name="id" value={l.id} />
                <input name="icalImportUrl" type="url" placeholder="https://…/calendar.ics" aria-label={m.properties.importUrl} className={inputClass} autoComplete="off" />
                <p className="text-xs text-muted">{m.properties.importUrlHint}</p>
                <SubmitButton small>{m.common.save}</SubmitButton>
              </ActionForm>
            </details>
          )}
        </div>
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">↑ {m.properties.feedUrl}</p>
          {l.feedUrl ? (
            <>
              <CopyField value={l.feedUrl} copy={m.common.copy} copied={m.common.copied} />
              <p className="text-xs text-muted">{m.properties.feedHint}</p>
              {canWrite && (
                <ActionForm action={rotateFeedAction} confirm={m.properties.rotateConfirm}>
                  <input type="hidden" name="id" value={l.id} />
                  <SubmitButton variant="ghost" small>↻ {m.properties.rotate}</SubmitButton>
                </ActionForm>
              )}
            </>
          ) : <p className="text-sm text-muted">—</p>}
        </div>
      </div>
      {(canSync || canWrite) && (
        <footer className="flex flex-wrap items-start gap-2 border-t border-line px-5 py-3">
          {canSync && l.active && l.importUrlMasked && (
            <ActionForm action={syncListingAction}><input type="hidden" name="id" value={l.id} /><SubmitButton small variant="secondary" pendingLabel={m.common.loading}>↻ {m.properties.syncNow}</SubmitButton></ActionForm>
          )}
          {canWrite && (
            <ActionForm action={listingToggleAction}><input type="hidden" name="id" value={l.id} /><input type="hidden" name="active" value={String(!l.active)} /><SubmitButton small variant="ghost">{l.active ? m.properties.disableListing : m.properties.enableListing}</SubmitButton></ActionForm>
          )}
          {canWrite && (
            <ActionForm action={deleteListingAction} confirm={m.properties.deleteListingConfirm} className="ml-auto"><input type="hidden" name="id" value={l.id} /><SubmitButton small variant="ghost" className="text-bad">{m.properties.deleteListing}</SubmitButton></ActionForm>
          )}
        </footer>
      )}
    </section>
  );
}
