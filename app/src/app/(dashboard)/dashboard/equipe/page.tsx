import { requirePage } from "@/lib/auth/session";
import { getT } from "@/lib/i18n/server";
import { fmtAgo, fmtDate } from "@/lib/i18n/format";
import { listTeam } from "@/modules/organizations/service";
import { ActionForm, DialogButton, SubmitButton } from "@/components/client";
import { Card, Field, Notice, PageHeader, Pill, Table, inputClass } from "@/components/ui";
import { changeRoleAction, inviteAction, removeMemberAction, resetLinkAction, revokeInviteAction } from "@/app/actions";

export const metadata = { title: "Team" };

export default async function TeamPage() {
  const ctx = await requirePage("team:manage");
  const { locale, m } = await getT();
  const { members, invitations } = await listTeam(ctx);
  const link = { label: m.team.inviteLink, copy: m.common.copy, copied: m.common.copied };

  return (
    <>
      <PageHeader
        title={m.team.title}
        lead={m.team.lead}
        actions={
          <DialogButton label={<>＋ {m.team.invite}</>} title={m.team.invite}>
            <ActionForm action={inviteAction} className="space-y-4" showLink={link}>
              <Field label={m.auth.email} htmlFor="i-email"><input id="i-email" name="email" type="email" required className={inputClass} /></Field>
              <Field label={m.team.role} htmlFor="i-role">
                <select id="i-role" name="role" defaultValue="MANAGER" className={inputClass}>
                  <option value="MANAGER">{m.roles.MANAGER}</option>
                  <option value="VIEWER">{m.roles.VIEWER}</option>
                  <option value="OWNER">{m.roles.OWNER}</option>
                </select>
              </Field>
              <p className="text-xs text-muted">{m.team.rolesHelp}</p>
              <SubmitButton>{m.team.invite}</SubmitButton>
            </ActionForm>
          </DialogButton>
        }
      />
      <Notice>{m.team.rolesHelp}</Notice>
      <Card title={m.team.member} pad={false}>
        <Table head={[m.settings.name, m.auth.email, m.team.role, m.team.lastLogin, ""]}>
          {members.map((mb) => {
            const self = mb.userId === ctx.userId;
            return (
              <tr key={mb.userId}>
                <td className="px-4 py-3 font-medium">{mb.user.name}{self && <span className="ml-1 text-xs text-muted">({m.team.you})</span>}</td>
                <td className="px-4 py-3">{mb.user.email}</td>
                <td className="px-4 py-3">
                  {self ? <Pill>{m.roles[mb.role]}</Pill> : (
                    <ActionForm action={changeRoleAction} className="flex items-center gap-2">
                      <input type="hidden" name="userId" value={mb.userId} />
                      <select name="role" defaultValue={mb.role} aria-label={m.team.role} className={inputClass + " !h-8 !w-auto"}>
                        <option value="OWNER">{m.roles.OWNER}</option><option value="MANAGER">{m.roles.MANAGER}</option><option value="VIEWER">{m.roles.VIEWER}</option>
                      </select>
                      <SubmitButton small variant="secondary">{m.common.save}</SubmitButton>
                    </ActionForm>
                  )}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">{fmtAgo(m, mb.user.lastLoginAt)}</td>
                <td className="px-4 py-3">
                  {!self && (
                    <div className="flex flex-wrap justify-end gap-1">
                      <ActionForm action={resetLinkAction} showLink={{ ...link, label: m.team.resetLinkInfo }}><input type="hidden" name="userId" value={mb.userId} /><SubmitButton small variant="ghost">{m.team.resetLink}</SubmitButton></ActionForm>
                      <ActionForm action={removeMemberAction} confirm={m.team.removeConfirm}><input type="hidden" name="userId" value={mb.userId} /><SubmitButton small variant="ghost" className="text-bad">{m.team.remove}</SubmitButton></ActionForm>
                    </div>
                  )}
                </td>
              </tr>
            );
          })}
        </Table>
      </Card>
      {invitations.length > 0 && (
        <Card title={m.team.pending} pad={false}>
          <Table head={[m.auth.email, m.team.role, m.team.expires, ""]}>
            {invitations.map((i) => (
              <tr key={i.id}>
                <td className="px-4 py-3">{i.email}</td>
                <td className="px-4 py-3"><Pill>{m.roles[i.role]}</Pill></td>
                <td className="px-4 py-3 tabular-nums">{fmtDate(locale, i.expiresAt.toISOString().slice(0, 10))}</td>
                <td className="px-4 py-3 text-right"><ActionForm action={revokeInviteAction}><input type="hidden" name="id" value={i.id} /><SubmitButton small variant="ghost" className="text-bad">{m.team.revoke}</SubmitButton></ActionForm></td>
              </tr>
            ))}
          </Table>
        </Card>
      )}
    </>
  );
}
