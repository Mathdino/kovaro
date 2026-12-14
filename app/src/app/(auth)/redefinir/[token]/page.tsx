import Link from "next/link";
import { getT } from "@/lib/i18n/server";
import { findReset } from "@/modules/auth/service";
import { ActionForm, SubmitButton } from "@/components/client";
import { Field, inputClass, Notice } from "@/components/ui";
import { resetPasswordAction } from "@/app/actions";

export default async function ResetPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const { m } = await getT();
  const valid = await findReset(token);
  return (
    <div className="space-y-8">
      <h1 className="font-heading text-3xl font-bold tracking-tight">{m.auth.resetTitle}</h1>
      {!valid ? (
        <Notice tone="bad">{m.auth.tokenInvalid}</Notice>
      ) : (
        <ActionForm action={resetPasswordAction} className="space-y-4">
          <input type="hidden" name="token" value={token} />
          <Field label={m.auth.newPassword} hint={m.auth.newPasswordHint} htmlFor="password">
            <input id="password" name="password" type="password" minLength={10} autoComplete="new-password" required className={inputClass} />
          </Field>
          <SubmitButton className="w-full">{m.auth.resetSubmit}</SubmitButton>
        </ActionForm>
      )}
      <Link href="/login" className="text-sm font-medium underline underline-offset-4">{m.auth.backToLogin}</Link>
    </div>
  );
}
