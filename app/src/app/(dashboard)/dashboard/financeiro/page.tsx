import { requirePage } from "@/lib/auth/session";
import { can } from "@/lib/auth/rbac";
import { getT } from "@/lib/i18n/server";
import { fmtDate, fmtMoney } from "@/lib/i18n/format";
import { addMonths, isISODate, startOfMonth, todayIn } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { listFinance } from "@/modules/finance/service";
import { ActionForm, DialogButton, SubmitButton } from "@/components/client";
import { Empty, Field, PageHeader, Pill, Stat, Table, buttonClass, inputClass } from "@/components/ui";
import { createFinanceAction, deleteFinanceAction } from "@/app/actions";
import Link from "next/link";

export const metadata = { title: "Finance" };

export default async function FinancePage({ searchParams }: { searchParams: Promise<{ m?: string; p?: string }> }) {
  const ctx = await requirePage("finance:read");
  const { locale, m } = await getT();
  const sp = await searchParams;
  const today = todayIn(ctx.orgTimezone);
  const month = sp.m && isISODate(sp.m + "-01") ? sp.m + "-01" : startOfMonth(today);
  const from = month, to = addMonths(month, 1);
  const { rows, totals } = await listFinance(ctx, { from, to, propertyId: sp.p });
  const props = await prisma.property.findMany({ where: { organizationId: ctx.organizationId, status: { not: "ARCHIVED" } }, select: { id: true, name: true }, orderBy: { name: "asc" } });
  const canWrite = can(ctx.role, "finance:write");
  const money = (n: number) => fmtMoney(locale, n, ctx.currency);
  const nav = (d: string) => `?m=${d.slice(0, 7)}${sp.p ? `&p=${sp.p}` : ""}`;

  return (
    <>
      <PageHeader
        title={m.finance.title}
        lead={m.finance.lead}
        actions={canWrite && (
          <DialogButton label={<>＋ {m.finance.add}</>} title={m.finance.add}>
            <ActionForm action={createFinanceAction} className="space-y-4" resetOnOk>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label={m.finance.kind} htmlFor="f-kind">
                  <select id="f-kind" name="kind" className={inputClass}><option value="INCOME">{m.finance.income}</option><option value="EXPENSE">{m.finance.expense}</option></select>
                </Field>
                <Field label={m.common.date} htmlFor="f-date"><input id="f-date" name="date" type="date" required defaultValue={today} className={inputClass} /></Field>
              </div>
              <Field label={m.common.property} htmlFor="f-prop">
                <select id="f-prop" name="propertyId" defaultValue={sp.p ?? ""} className={inputClass}>
                  <option value="">{m.finance.general}</option>
                  {props.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </Field>
              <Field label={`${m.finance.amount} (${ctx.currency})`} htmlFor="f-amount"><input id="f-amount" name="amount" inputMode="decimal" required placeholder="0.00" className={inputClass} /></Field>
              <Field label={m.finance.description} htmlFor="f-desc"><input id="f-desc" name="description" required minLength={2} maxLength={200} className={inputClass} /></Field>
              <SubmitButton>{m.common.save}</SubmitButton>
            </ActionForm>
          </DialogButton>
        )}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link href={nav(addMonths(month, -1))} className={buttonClass("secondary", true)} aria-label={m.common.previous}>←</Link>
          <h2 className="min-w-40 text-center font-heading text-lg font-semibold capitalize">{fmtDate(locale, month, { month: "long", year: "numeric" })}</h2>
          <Link href={nav(addMonths(month, 1))} className={buttonClass("secondary", true)} aria-label={m.common.next}>→</Link>
        </div>
        <form className="flex gap-2">
          <input type="hidden" name="m" value={month.slice(0, 7)} />
          <select name="p" defaultValue={sp.p ?? ""} aria-label={m.common.property} className={inputClass + " !h-9 !w-auto"}>
            <option value="">{m.common.all} · {m.nav.properties}</option>
            {props.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <button className={buttonClass("secondary", true) + " !h-9"}>{m.common.apply}</button>
        </form>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat label={m.finance.income} value={money(totals.income)} />
        <Stat label={m.finance.expense} value={money(totals.expense)} />
        <Stat label={m.finance.net} value={money(totals.net)} tone={totals.net < 0 ? "bad" : undefined} />
      </div>
      {rows.length === 0 ? <Empty title={m.finance.empty} /> : (
        <div className="overflow-hidden rounded-xl border border-line bg-surface">
          <Table head={[m.common.date, m.common.property, m.finance.description, m.finance.kind, m.finance.amount, ""]}>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-2.5 whitespace-nowrap tabular-nums">{fmtDate(locale, r.date.toISOString().slice(0, 10))}</td>
                <td className="px-4 py-2.5">{r.property?.name ?? <span className="text-muted">{m.finance.general}</span>}</td>
                <td className="px-4 py-2.5">{r.description}</td>
                <td className="px-4 py-2.5">{r.kind === "INCOME" ? <Pill tone="ok">＋ {m.finance.income}</Pill> : <Pill>− {m.finance.expense}</Pill>}</td>
                <td className="px-4 py-2.5 text-right tabular-nums">{r.kind === "EXPENSE" ? "−" : ""}{fmtMoney(locale, r.amount.toString(), r.currency)}</td>
                <td className="px-4 py-2.5 text-right">
                  {canWrite && <ActionForm action={deleteFinanceAction} confirm={m.finance.deleteConfirm}><input type="hidden" name="id" value={r.id} /><SubmitButton variant="ghost" small className="text-bad">{m.common.delete}</SubmitButton></ActionForm>}
                </td>
              </tr>
            ))}
          </Table>
        </div>
      )}
    </>
  );
}
