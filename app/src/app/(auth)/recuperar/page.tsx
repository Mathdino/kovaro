import Link from "next/link";
import { getT } from "@/lib/i18n/server";
import { ActionForm, SubmitButton } from "@/components/client";
import { Field, inputClass } from "@/components/ui";
import { requestResetAction } from "@/app/actions";

export default async function RecoverPage() {
  const { m } = await getT();
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="font-heading text-3xl font-bold tracking-tight">{m.auth.resetTitle}</h1>
        <p className="text-sm text-muted">{m.auth.resetLead}</p>
      </div>
      <ActionForm action={requestResetAction} className="space-y-4" resetOnOk>
        <Field label={m.auth.email} htmlFor="email">
          <input id="email" name="email" type="email" autoComplete="email" required className={inputClass} />
        </Field>
        <SubmitButton className="w-full">{m.auth.resetSend}</SubmitButton>
      </ActionForm>
      <Link href="/login" className="text-sm font-medium underline underline-offset-4">{m.auth.backToLogin}</Link>
    </div>
  );
}
