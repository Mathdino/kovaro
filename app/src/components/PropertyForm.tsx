import type { Messages } from "@/lib/i18n/messages";
import { ActionForm, SubmitButton, type ActionResult } from "./client";
import { Field, inputClass } from "./ui";

const ZONES = Intl.supportedValuesOf("timeZone");

/** Formulário de imóvel (criar/editar). Fuso por imóvel, padrão = fuso da organização. */
export function PropertyForm({ m, action, defaults, submitLabel }: { m: Messages; action: (p: ActionResult, fd: FormData) => Promise<ActionResult>; defaults: { id?: string; name?: string; nickname?: string | null; timezone: string; address?: string | null }; submitLabel: string }) {
  return (
    <ActionForm action={action} className="space-y-4">
      {defaults.id && <input type="hidden" name="id" value={defaults.id} />}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label={m.properties.name} htmlFor="p-name"><input id="p-name" name="name" required minLength={2} maxLength={120} defaultValue={defaults.name} className={inputClass} /></Field>
        <Field label={`${m.properties.nickname} (${m.common.optional})`} htmlFor="p-nick"><input id="p-nick" name="nickname" maxLength={60} defaultValue={defaults.nickname ?? ""} className={inputClass} /></Field>
      </div>
      <Field label={m.properties.timezone} htmlFor="p-tz">
        <input id="p-tz" name="timezone" required list="tz-list" defaultValue={defaults.timezone} className={inputClass} />
        <datalist id="tz-list">{ZONES.map((z) => <option key={z} value={z} />)}</datalist>
      </Field>
      <Field label={`${m.properties.address} (${m.common.optional})`} htmlFor="p-addr"><input id="p-addr" name="address" maxLength={300} defaultValue={defaults.address ?? ""} className={inputClass} /></Field>
      <SubmitButton>{submitLabel}</SubmitButton>
    </ActionForm>
  );
}
