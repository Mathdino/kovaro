import "server-only";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { assertCan, type Ctx } from "@/lib/auth/session";
import { NotFoundError } from "@/lib/errors";
import { fromISODate, isISODate } from "@/lib/dates";
import { audit } from "@/lib/audit";
import { isUuid } from "../properties/service";

/** Fase inicial: lançamentos manuais (o iCal não traz valores de forma confiável). */
export const financeInput = z.object({
  propertyId: z.string().uuid().optional().or(z.literal("").transform(() => undefined)),
  kind: z.enum(["INCOME", "EXPENSE"]),
  date: z.string().refine(isISODate, "date"),
  amount: z.string().trim().transform((v) => v.replace(",", ".")).refine((v) => /^\d{1,10}(\.\d{1,2})?$/.test(v) && Number(v) > 0, "amount"),
  description: z.string().trim().min(2).max(200),
});

export async function listFinance(ctx: Ctx, opts: { from: string; to: string; propertyId?: string }) {
  assertCan(ctx, "finance:read");
  const rows = await prisma.financeEntry.findMany({
    where: { organizationId: ctx.organizationId, date: { gte: fromISODate(opts.from), lt: fromISODate(opts.to) }, ...(opts.propertyId && isUuid(opts.propertyId) ? { propertyId: opts.propertyId } : {}) },
    include: { property: { select: { name: true } } },
    orderBy: { date: "desc" },
  });
  // Soma em centavos (inteiro), nunca float.
  let income = 0n, expense = 0n;
  for (const r of rows) {
    const [int, frac = ""] = r.amount.toFixed(2).split(".");
    const cents = BigInt(int) * 100n + BigInt((frac + "00").slice(0, 2));
    if (r.kind === "INCOME") income += cents; else expense += cents;
  }
  return { rows, totals: { income: Number(income) / 100, expense: Number(expense) / 100, net: Number(income - expense) / 100 } };
}

export async function createFinance(ctx: Ctx, raw: unknown) {
  assertCan(ctx, "finance:write");
  const d = financeInput.parse(raw);
  if (d.propertyId) {
    const ok = await prisma.property.count({ where: { id: d.propertyId, organizationId: ctx.organizationId } });
    if (!ok) throw new NotFoundError();
  }
  const e = await prisma.financeEntry.create({
    data: { organizationId: ctx.organizationId, propertyId: d.propertyId ?? null, kind: d.kind, date: fromISODate(d.date), amount: d.amount, currency: ctx.currency, description: d.description, createdById: ctx.userId },
  });
  await audit({ organizationId: ctx.organizationId, actorUserId: ctx.userId, action: "finance.create", entity: "FinanceEntry", entityId: e.id });
}

export async function deleteFinance(ctx: Ctx, id: string) {
  assertCan(ctx, "finance:write");
  if (!isUuid(id)) throw new NotFoundError();
  const r = await prisma.financeEntry.deleteMany({ where: { id, organizationId: ctx.organizationId } });
  if (!r.count) throw new NotFoundError();
  await audit({ organizationId: ctx.organizationId, actorUserId: ctx.userId, action: "finance.delete", entity: "FinanceEntry", entityId: id });
}
