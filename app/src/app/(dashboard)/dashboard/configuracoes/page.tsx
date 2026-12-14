import { requireUser } from "@/lib/auth/session";
import { can } from "@/lib/auth/rbac";
import { getT } from "@/lib/i18n/server";
import { LOCALE_NAME, LOCALES } from "@/lib/i18n/messages";
import { prisma } from "@/lib/prisma";
import { ActionForm, SubmitButton } from "@/components/client";
import { Card, Field, Notice, PageHeader, inputClass } from "@/components/ui";
import { orgSettingsAction, passwordAction, profileAction } from "@/app/actions";

export const metadata = { title: "Settings" };
const ZONES = Intl.supportedValuesOf("timeZone");

export default async function SettingsPage() {
  const ctx = await requireUser();
  const { locale, m } = await getT();
  const org = await prisma.organization.findUniqueOrThrow({ where: { id: ctx.organizationId } });
  const isOwner = can(ctx.role, "org:settings");

  return (
    <>
      <PageHeader title={m.settings.title} />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card title={m.settings.profile}>
          <ActionForm action={profileAction} className="space-y-4">
            <Field label={m.settings.name} htmlFor="s-name"><input id="s-name" name="name" required minLength={2} defaultValue={ctx.name} className={inputClass} /></Field>
            <Field label={m.auth.email}><input value={ctx.email} readOnly className={inputClass + " bg-canvas"} /></Field>
            <Field label={m.common.language} htmlFor="s-lang">
              <select id="s-lang" name="locale" defaultValue={locale} className={inputClass}>{LOCALES.map((l) => <option key={l} value={l}>{LOCALE_NAME[l]}</option>)}</select>
            </Field>
            <SubmitButton>{m.common.save}</SubmitButton>
          </ActionForm>
        </Card>

        <Card title={m.settings.organisation}>
          {!isOwner && <div className="mb-4"><Notice>{m.settings.ownerOnly}</Notice></div>}
          <ActionForm action={orgSettingsAction} className="space-y-4">
            <fieldset disabled={!isOwner} className="space-y-4 disabled:opacity-70">
              <Field label={m.settings.orgName} htmlFor="o-name"><input id="o-name" name="name" required defaultValue={org.name} className={inputClass} /></Field>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label={m.settings.defaultLocale} htmlFor="o-lang">
                  <select id="o-lang" name="defaultLocale" defaultValue={org.defaultLocale} className={inputClass}>{LOCALES.map((l) => <option key={l} value={l}>{LOCALE_NAME[l]}</option>)}</select>
                </Field>
                <Field label={m.settings.currency} htmlFor="o-cur">
                  <select id="o-cur" name="currency" defaultValue={org.currency} className={inputClass}>{["EUR", "CHF", "GBP", "USD", "BRL"].map((c) => <option key={c}>{c}</option>)}</select>
                </Field>
              </div>
              <Field label={m.settings.timezone} htmlFor="o-tz">
                <input id="o-tz" name="timezone" list="o-tz-list" required defaultValue={org.timezone} className={inputClass} />
                <datalist id="o-tz-list">{ZONES.map((z) => <option key={z} value={z} />)}</datalist>
              </Field>
              {isOwner && <SubmitButton>{m.common.save}</SubmitButton>}
            </fieldset>
          </ActionForm>
        </Card>

        <Card title={m.settings.security}>
          <ActionForm action={passwordAction} className="space-y-4" resetOnOk>
            <Field label={m.settings.currentPassword} htmlFor="pw-cur"><input id="pw-cur" name="current" type="password" autoComplete="current-password" required className={inputClass} /></Field>
            <Field label={m.settings.newPassword} hint={m.auth.newPasswordHint} htmlFor="pw-new"><input id="pw-new" name="next" type="password" minLength={10} autoComplete="new-password" required className={inputClass} /></Field>
            <SubmitButton>{m.settings.changePassword}</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
