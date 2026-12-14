import "server-only";
import { z } from "zod";
import { prisma, type Prisma } from "@/lib/prisma";
import { assertCan, type Ctx } from "@/lib/auth/session";
import { NotFoundError } from "@/lib/errors";
import { fromISODate, isISODate, toISODate, type ISODate } from "@/lib/dates";
import { audit } from "@/lib/audit";
import { isUuid } from "../properties/service";

export const reservationFilter = z.object({
  propertyId: z.string().uuid().optional(),
  channel: z.enum(["AIRBNB", "BOOKING", "MANUAL", "UNKNOWN"]).optional(),
  status: z.enum(["ACTIVE", "CANCELLED", "UNKNOWN_BLOCK"]).optional(),
  from: z.string().refine(isISODate).optional(),
  to: z.string().refine(isISODate).optional(),
  includeEchoes: z.boolean().optional(),
});
export type ReservationFilter = z.infer<typeof reservationFilter>;

export async function listReservations(ctx: Ctx, raw: unknown, take = 300) {
  assertCan(ctx, "reservation:read");
  const f = reservationFilter.parse(raw ?? {});
  const where: Prisma.ReservationWhereInput = {
    organizationId: ctx.organizationId,
    ...(f.propertyId ? { propertyId: f.propertyId } : {}),
    ...(f.channel ? { sourceChannel: f.channel } : {}),
    ...(f.status ? { status: f.status } : {}),
    ...(f.includeEchoes ? {} : { isEcho: false }),
    ...(f.from ? { checkOutDate: { gt: fromISODate(f.from) } } : {}),
    ...(f.to ? { checkInDate: { lt: fromISODate(f.to) } } : {}),
  };
  const rows = await prisma.reservation.findMany({
    where,
    include: { property: { select: { id: true, name: true, nickname: true } } },
    orderBy: [{ checkInDate: "asc" }],
    take,
  });
  const conflictIds = await conflictReservationIds(ctx);
  return rows.map((r) => ({ ...r, inConflict: conflictIds.has(r.id) }));
}

/** IDs de reservas que estão em algum conflito aberto. */
export async function conflictReservationIds(ctx: Ctx, propertyId?: string) {
  const issues = await prisma.syncIssue.findMany({ where: { organizationId: ctx.organizationId, type: "CONFLICT", resolvedAt: null, ...(propertyId ? { propertyId } : {}) }, select: { details: true } });
  const ids = new Set<string>();
  for (const i of issues) {
    const d = i.details as { a?: { kind: string; id: string }; b?: { kind: string; id: string } };
    for (const x of [d.a, d.b]) if (x) ids.add(x.id);
  }
  return ids;
}

export async function getReservation(ctx: Ctx, id: string) {
  assertCan(ctx, "reservation:read");
  if (!isUuid(id)) throw new NotFoundError();
  const r = await prisma.reservation.findFirst({
    where: { id, organizationId: ctx.organizationId },
    include: {
      property: { select: { id: true, name: true, timezone: true } },
      externalRefs: { select: { provider: true, channelListing: { select: { channel: true, label: true } }, createdAt: true } },
      changes: { orderBy: { createdAt: "desc" }, take: 20 },
    },
  });
  if (!r) throw new NotFoundError();
  return r;
}

export const reservationEdit = z.object({
  guestName: z.string().trim().max(120).optional().transform((v) => v || null),
  totalAmount: z.string().trim().optional().transform((v) => (v ? v.replace(",", ".") : null)).refine((v) => v === null || /^\d{1,10}(\.\d{1,2})?$/.test(v), "amount"),
  notes: z.string().trim().max(2000).optional().transform((v) => v || null),
});

/** Preenchimento MANUAL (nunca vem do iCal). */
export async function updateReservationManual(ctx: Ctx, id: string, raw: unknown) {
  assertCan(ctx, "reservation:write");
  const r = await getReservation(ctx, id);
  const data = reservationEdit.parse(raw);
  await prisma.reservation.update({ where: { id: r.id }, data: { ...data, currency: data.totalAmount ? ctx.currency : null } });
  await prisma.reservationChange.create({ data: { reservationId: r.id, kind: "MANUAL_EDIT", actorUserId: ctx.userId, after: { fields: Object.keys(data) } } });
  await audit({ organizationId: ctx.organizationId, actorUserId: ctx.userId, action: "reservation.edit", entity: "Reservation", entityId: r.id });
}

/** Itens da agenda unificada no intervalo [from, to). */
export async function calendarData(ctx: Ctx, opts: { from: ISODate; to: ISODate; propertyId?: string; channel?: string }) {
  assertCan(ctx, "reservation:read");
  const propertyFilter = opts.propertyId && isUuid(opts.propertyId) ? { id: opts.propertyId } : {};
  const properties = await prisma.property.findMany({
    where: { organizationId: ctx.organizationId, status: "ACTIVE", ...propertyFilter },
    select: { id: true, name: true, nickname: true, timezone: true, listings: { select: { channel: true, status: true, lastSuccessfulSyncAt: true, active: true } } },
    orderBy: { name: "asc" },
  });
  const ids = properties.map((p) => p.id);
  const ch = opts.channel === "AIRBNB" || opts.channel === "BOOKING" || opts.channel === "MANUAL" ? opts.channel : undefined;
  const [reservations, blocks, conflicts] = await Promise.all([
    ch === "MANUAL" ? [] : prisma.reservation.findMany({
      where: { organizationId: ctx.organizationId, propertyId: { in: ids }, status: { in: ["ACTIVE", "UNKNOWN_BLOCK"] }, isEcho: false, checkOutDate: { gt: fromISODate(opts.from) }, checkInDate: { lt: fromISODate(opts.to) }, ...(ch ? { sourceChannel: ch } : {}) },
      select: { id: true, propertyId: true, sourceChannel: true, status: true, checkInDate: true, checkOutDate: true, guestName: true, missingCount: true },
    }),
    ch && ch !== "MANUAL" ? [] : prisma.availabilityBlock.findMany({
      where: { organizationId: ctx.organizationId, propertyId: { in: ids }, deletedAt: null, endDate: { gt: fromISODate(opts.from) }, startDate: { lt: fromISODate(opts.to) } },
      select: { id: true, propertyId: true, startDate: true, endDate: true, reason: true },
    }),
    conflictReservationIds(ctx),
  ]);
  return {
    properties,
    items: [
      ...reservations.map((r) => ({ id: r.id, kind: "RES" as const, propertyId: r.propertyId, source: r.sourceChannel, state: r.status, start: toISODate(r.checkInDate), end: toISODate(r.checkOutDate), label: r.guestName, conflict: conflicts.has(r.id), suspect: r.missingCount > 0 })),
      ...blocks.map((b) => ({ id: b.id, kind: "BLOCK" as const, propertyId: b.propertyId, source: "MANUAL" as const, state: "MANUAL" as const, start: toISODate(b.startDate), end: toISODate(b.endDate), label: b.reason, conflict: conflicts.has(b.id), suspect: false })),
    ],
  };
}
export type CalendarItem = Awaited<ReturnType<typeof calendarData>>["items"][number];
