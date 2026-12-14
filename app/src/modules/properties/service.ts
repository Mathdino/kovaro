import "server-only";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { assertCan, type Ctx } from "@/lib/auth/session";
import { NotFoundError } from "@/lib/errors";
import { isValidTimeZone } from "@/lib/dates";
import { audit } from "@/lib/audit";

export const propertyInput = z.object({
  name: z.string().trim().min(2).max(120),
  nickname: z.string().trim().max(60).optional().transform((v) => v || null),
  timezone: z.string().trim().refine(isValidTimeZone, "timezone"),
  address: z.string().trim().max(300).optional().transform((v) => v || null),
  status: z.enum(["ACTIVE", "INACTIVE"]).default("ACTIVE"),
});

export const isUuid = (id: string) => z.string().uuid().safeParse(id).success;

/** Toda leitura filtra pelo organizationId da SESSÃO (nunca do cliente) → sem IDOR. */
export async function listProperties(ctx: Ctx, opts: { q?: string; status?: string } = {}) {
  assertCan(ctx, "property:read");
  const st = opts.status === "ACTIVE" || opts.status === "INACTIVE" || opts.status === "ARCHIVED" ? opts.status : undefined;
  return prisma.property.findMany({
    where: {
      organizationId: ctx.organizationId,
      ...(st ? { status: st } : { status: { not: "ARCHIVED" } }),
      ...(opts.q ? { OR: [{ name: { contains: opts.q, mode: "insensitive" } }, { nickname: { contains: opts.q, mode: "insensitive" } }] } : {}),
    },
    include: {
      listings: { orderBy: { channel: "asc" }, select: { id: true, channel: true, status: true, active: true, lastSuccessfulSyncAt: true, consecutiveFailures: true } },
      _count: { select: { issues: { where: { resolvedAt: null } } } },
    },
    orderBy: [{ status: "asc" }, { name: "asc" }],
  });
}

export async function getProperty(ctx: Ctx, id: string) {
  assertCan(ctx, "property:read");
  if (!isUuid(id)) throw new NotFoundError();
  const p = await prisma.property.findFirst({ where: { id, organizationId: ctx.organizationId }, include: { listings: { orderBy: { channel: "asc" } } } });
  if (!p) throw new NotFoundError();
  return p;
}

export async function createProperty(ctx: Ctx, raw: unknown) {
  assertCan(ctx, "property:write");
  const data = propertyInput.parse(raw);
  const p = await prisma.property.create({ data: { ...data, organizationId: ctx.organizationId } });
  await audit({ organizationId: ctx.organizationId, actorUserId: ctx.userId, action: "property.create", entity: "Property", entityId: p.id });
  return p;
}

export async function updateProperty(ctx: Ctx, id: string, raw: unknown) {
  assertCan(ctx, "property:write");
  await getProperty(ctx, id);
  const data = propertyInput.partial().parse(raw);
  const p = await prisma.property.update({ where: { id }, data });
  await audit({ organizationId: ctx.organizationId, actorUserId: ctx.userId, action: "property.update", entity: "Property", entityId: id });
  return p;
}

export async function setPropertyStatus(ctx: Ctx, id: string, status: "ACTIVE" | "INACTIVE" | "ARCHIVED") {
  assertCan(ctx, "property:write");
  await getProperty(ctx, id);
  await prisma.property.update({ where: { id }, data: { status } });
  await audit({ organizationId: ctx.organizationId, actorUserId: ctx.userId, action: "property.status", entity: "Property", entityId: id, details: { status } });
}
