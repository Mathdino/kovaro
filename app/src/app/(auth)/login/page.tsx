import Link from "next/link";
import { redirect } from "next/navigation";
import { getCtx } from "@/lib/auth/session";
import { getT } from "@/lib/i18n/server";
import { ActionForm, SubmitButton } from "@/components/client";
import { Field, inputClass } from "@/components/ui";
import { loginAction } from "@/app/actions";

export const metadata = { title: "Login" };

export default async function LoginPage() {
  if (await getCtx()) redirect("/dashboard");
  const { m } = await getT();
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="font-heading text-3xl font-bold tracking-tight">{m.auth.loginTitle}</h1>
        <p className="text-sm text-muted">{m.auth.loginLead}</p>
      </div>
      <ActionForm action={loginAction} className="space-y-4">
        <Field label={m.auth.email} htmlFor="email">
          <input id="email" name="email" type="email" autoComplete="username" required className={inputClass} />
        </Field>
        <Field label={m.auth.password} htmlFor="password">
          <input id="password" name="password" type="password" autoComplete="current-password" required className={inputClass} />
        </Field>
        <SubmitButton className="w-full">{m.auth.submit}</SubmitButton>
      </ActionForm>
      <div className="space-y-3 border-t border-line pt-5 text-sm">
        <Link href="/recuperar" className="font-medium underline underline-offset-4 hover:text-focus">{m.auth.forgot}</Link>
        <p className="flex items-start gap-2 text-muted">
          <svg aria-hidden viewBox="0 0 16 16" className="mt-0.5 size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="7" width="10" height="7" rx="1.5" /><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" /></svg>
          {m.auth.inviteOnly}
        </p>
      </div>
    </div>
  );
}
