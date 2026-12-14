import Link from "next/link";
import { getT } from "@/lib/i18n/server";
import { fill } from "@/lib/i18n/format";
import { findInvitation } from "@/modules/auth/service";
import { ActionForm, SubmitButton } from "@/components/client";
import { Field, inputClass, Notice } from "@/components/ui";
import { acceptInviteAction } from "@/app/actions";

export const metadata = { title: "Invitation" };

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const { m } = await getT();
  const inv = await findInvitation(token);
  if (!inv) {
    return (
      <div className="space-y-6">
        <h1 className="font-heading text-3xl font-bold tracking-tight">{m.auth.inviteTitle}</h1>
        <Notice tone="bad">{m.auth.tokenInvalid}</Notice>
        <Link href="/login" className="text-sm font-medium underline underline-offset-4">{m.auth.backToLogin}</Link>
      </div>
    );
  }
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="font-heading text-3xl font-bold tracking-tight">{m.auth.inviteTitle}</h1>
        <p className="text-sm text-muted">{fill(m.auth.inviteLead, { org: inv.organization.name, role: m.roles[inv.role] })}</p>
      </div>
      <ActionForm action={acceptInviteAction} className="space-y-4">
        <input type="hidden" name="token" value={token} />
        <Field label={m.auth.email}>
          <input value={inv.email} readOnly className={inputClass + " bg-canvas"} />
        </Field>
        {inv.userExists ? (
          <>
            <Notice>{m.auth.inviteExisting}</Notice>
            <Field label={m.auth.password} htmlFor="password">
              <input id="password" name="password" type="password" autoComplete="current-password" required className={inputClass} />
            </Field>
          </>
        ) : (
          <>
            <Field label={m.auth.yourName} htmlFor="name">
              <input id="name" name="name" autoComplete="name" required minLength={2} className={inputClass} />
            </Field>
            <Field label={m.auth.newPassword} hint={m.auth.newPasswordHint} htmlFor="password">
              <input id="password" name="password" type="password" minLength={10} autoComplete="new-password" required className={inputClass} />
            </Field>
          </>
        )}
        <SubmitButton className="w-full">{m.auth.activate}</SubmitButton>
      </ActionForm>
    </div>
  );
}
