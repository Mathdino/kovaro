import "server-only";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { assertCan, type Ctx } from "@/lib/auth/session";
import { AppError, NotFoundError } from "@/lib/errors";
import { fromISODate, isISODate, nightsBetween } from "@/lib/dates";
import { audit } from "@/lib/audit";
import { getProperty, isUuid } from "../properties/service";
import { refreshPropertyState } from "../integrations/sync/conflict";

export const blockInput = z.object({
  propertyId: z.string().uuid(),
  startDate: z.string().refine(isISODate, "date"),
  endDate: z.string().refine(isISODate, "date"),
  reason: z.string().trim().max(200).optional().transform((v) => v || null),
});

/** Bloqueio manual: sai nos dois feeds (Airbnb e Booking). Fim exclusivo. */
export async function createBlock(ctx: Ctx, raw: unknown) {
  assertCan(ctx, "block:write");
  const data = blockInput.parse(raw);
  if (data.endDate <= data.startDate) throw new AppError("END_BEFORE_START", 422);
  if (nightsBetween(data.startDate, data.endDate) > 366) throw new AppError("RANGE_TOO_LONG", 422);
  await getProperty(ctx, data.propertyId);
  const b = await prisma.availabilityBlock.create({
    data: { organizationId: ctx.organizationId, propertyId: data.propertyId, startDate: fromISODate(data.startDate), endDate: fromISODate(data.endDate), reason: data.reason, createdById: ctx.userId },
  });
  await refreshPropertyState(data.propertyId);
  await audit({ organizationId: ctx.organizationId, actorUserId: ctx.userId, action: "block.create", entity: "AvailabilityBlock", entityId: b.id, details: { start: data.startDate, end: data.endDate } });
  return b;
}

/** Exclusão autorizada = soft delete (some dos feeds, fica no histórico). */
export async function deleteBlock(ctx: Ctx, id: string) {
  assertCan(ctx, "block:write");
  if (!isUuid(id)) throw new NotFoundError();
  const b = await prisma.availabilityBlock.findFirst({ where: { id, organizationId: ctx.organizationId, deletedAt: null } });
  if (!b) throw new NotFoundError();
  await prisma.availabilityBlock.update({ where: { id }, data: { deletedAt: new Date() } });
  await refreshPropertyState(b.propertyId);
  await audit({ organizationId: ctx.organizationId, actorUserId: ctx.userId, action: "block.delete", entity: "AvailabilityBlock", entityId: id });
}
