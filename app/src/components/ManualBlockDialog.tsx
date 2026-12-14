import type { Messages } from "@/lib/i18n/messages";
import { ActionForm, DialogButton, SubmitButton } from "./client";
import { Field, inputClass, Notice } from "./ui";
import { createBlockAction } from "@/app/actions";

export function ManualBlockDialog({ m, properties, defaultProperty, today }: { m: Messages; properties: { id: string; name: string }[]; defaultProperty?: string; today: string }) {
  return (
    <DialogButton label={<>＋ {m.calendar.block}</>} title={m.calendar.blockTitle}>
      <ActionForm action={createBlockAction} className="space-y-4" resetOnOk>
        <Field label={m.common.property} htmlFor="b-prop">
          <select id="b-prop" name="propertyId" required defaultValue={defaultProperty} className={inputClass}>
            {properties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label={m.calendar.start} htmlFor="b-start"><input id="b-start" name="startDate" type="date" required min={today} className={inputClass} /></Field>
          <Field label={m.calendar.end} htmlFor="b-end"><input id="b-end" name="endDate" type="date" required min={today} className={inputClass} /></Field>
        </div>
        <Field label={`${m.calendar.reason} (${m.common.optional})`} htmlFor="b-reason"><input id="b-reason" name="reason" maxLength={200} className={inputClass} /></Field>
        <Notice>{m.calendar.blockHint}</Notice>
        <SubmitButton>{m.calendar.block}</SubmitButton>
      </ActionForm>
    </DialogButton>
  );
}
