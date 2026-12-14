import "server-only";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { assertCan, type Ctx } from "@/lib/auth/session";
import { AppError, NotFoundError } from "@/lib/errors";
import { randomToken, sha256Hex } from "@/lib/crypto";
import { env } from "@/lib/env";
import { isValidTimeZone } from "@/lib/dates";
import { audit } from "@/lib/audit";
import { hashPassword, MIN_PASSWORD, verifyPassword } from "@/lib/auth/password";
import { isUuid } from "../properties/service";

export const INVITE_TTL_MS = 7 * 24 * 3_600_000;
export const RESET_TTL_MS = 60 * 60_000;
const base = () => env.APP_BASE_URL.replace(/\/$/, "");

export async function listTeam(ctx: Ctx) {
  assertCan(ctx, "team:manage");
  const [members, invitations] = await Promise.all([
    prisma.membership.findMany({ where: { organizationId: ctx.organizationId }, include: { user: { select: { id: true, name: true, email: true, lastLoginAt: true, disabledAt: true } } }, orderBy: { createdAt: "asc" } }),
    prisma.invitation.findMany({ where: { organizationId: ctx.organizationId, acceptedAt: null, revokedAt: null, expiresAt: { gt: new Date() } }, orderBy: { createdAt: "desc" } }),
  ]);
  return { members, invitations };
}

export const inviteInput = z.object({ email: z.string().trim().toLowerCase().email().max(200), role: z.enum(["OWNER", "MANAGER", "VIEWER"]) });

/** Cria convite e devolve o link UMA vez (o banco guarda só o hash). */
export async function createInvitation(ctx: Pick<Ctx, "organizationId" | "userId" | "role">, raw: unknown) {
  assertCan(ctx, "team:manage");
  const d = inviteInput.parse(raw);
  const already = await prisma.membership.findFirst({ where: { organizationId: ctx.organizationId, user: { email: d.email } } });
  if (already) throw new AppError("ALREADY_MEMBER", 409);
  await prisma.invitation.updateMany({ where: { organizationId: ctx.organizationId, email: d.email, acceptedAt: null, revokedAt: null }, data: { revokedAt: new Date() } });
  const token = randomToken(32);
  const inv = await prisma.invitation.create({ data: { organizationId: ctx.organizationId, email: d.email, role: d.role, tokenHash: sha256Hex(token), expiresAt: new Date(Date.now() + INVITE_TTL_MS), invitedById: ctx.userId } });
  await audit({ organizationId: ctx.organizationId, actorUserId: ctx.userId, action: "invitation.create", entity: "Invitation", entityId: inv.id, details: { role: d.role } });
  return { link: `${base()}/convite/${token}`, expiresAt: inv.expiresAt };
}

export async function revokeInvitation(ctx: Ctx, id: string) {
  assertCan(ctx, "team:manage");
  if (!isUuid(id)) throw new NotFoundError();
  const r = await prisma.invitation.updateMany({ where: { id, organizationId: ctx.organizationId, acceptedAt: null }, data: { revokedAt: new Date() } });
  if (!r.count) throw new NotFoundError();
  await audit({ organizationId: ctx.organizationId, actorUserId: ctx.userId, action: "invitation.revoke", entity: "Invitation", entityId: id });
}

async function ownerCount(organizationId: string) {
  return prisma.membership.count({ where: { organizationId, role: "OWNER", user: { disabledAt: null } } });
}

export async function changeRole(ctx: Ctx, userId: string, role: "OWNER" | "MANAGER" | "VIEWER") {
  assertCan(ctx, "team:manage");
  if (!isUuid(userId)) throw new NotFoundError();
  const m = await prisma.membership.findUnique({ where: { userId_organizationId: { userId, organizationId: ctx.organizationId } } });
  if (!m) throw new NotFoundError();
  if (m.role === "OWNER" && role !== "OWNER" && (await ownerCount(ctx.organizationId)) <= 1) throw new AppError("LAST_OWNER", 409);
  await prisma.membership.update({ where: { userId_organizationId: { userId, organizationId: ctx.organizationId } }, data: { role } });
  await audit({ organizationId: ctx.organizationId, actorUserId: ctx.userId, action: "member.role", entity: "User", entityId: userId, details: { role } });
}

export async function removeMember(ctx: Ctx, userId: string) {
  assertCan(ctx, "team:manage");
  if (!isUuid(userId)) throw new NotFoundError();
  const m = await prisma.membership.findUnique({ where: { userId_organizationId: { userId, organizationId: ctx.organizationId } } });
  if (!m) throw new NotFoundError();
  if (m.role === "OWNER" && (await ownerCount(ctx.organizationId)) <= 1) throw new AppError("LAST_OWNER", 409);
  await prisma.$transaction([
    prisma.membership.delete({ where: { userId_organizationId: { userId, organizationId: ctx.organizationId } } }),
    prisma.session.deleteMany({ where: { userId, organizationId: ctx.organizationId } }),
  ]);
  await audit({ organizationId: ctx.organizationId, actorUserId: ctx.userId, action: "member.remove", entity: "User", entityId: userId });
}

/** Link de redefinição gerado pelo OWNER para um membro (sem e-mail configurado ainda). */
export async function createResetLinkFor(ctx: Ctx, userId: string) {
  assertCan(ctx, "team:manage");
  if (!isUuid(userId)) throw new NotFoundError();
  const m = await prisma.membership.findUnique({ where: { userId_organizationId: { userId, organizationId: ctx.organizationId } } });
  if (!m) throw new NotFoundError();
  const link = await issueResetToken(userId);
  await audit({ organizationId: ctx.organizationId, actorUserId: ctx.userId, action: "member.reset_link", entity: "User", entityId: userId });
  return link;
}

export async function issueResetToken(userId: string) {
  await prisma.passwordReset.updateMany({ where: { userId, usedAt: null }, data: { usedAt: new Date() } });
  const token = randomToken(32);
  await prisma.passwordReset.create({ data: { userId, tokenHash: sha256Hex(token), expiresAt: new Date(Date.now() + RESET_TTL_MS) } });
  return `${base()}/redefinir/${token}`;
}

export const orgSettingsInput = z.object({
  name: z.string().trim().min(2).max(120),
  defaultLocale: z.enum(["de", "en", "pt"]),
  currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/),
  timezone: z.string().trim().refine(isValidTimeZone),
});

export async function updateOrgSettings(ctx: Ctx, raw: unknown) {
  assertCan(ctx, "org:settings");
  const d = orgSettingsInput.parse(raw);
  await prisma.organization.update({ where: { id: ctx.organizationId }, data: d });
  await audit({ organizationId: ctx.organizationId, actorUserId: ctx.userId, action: "org.settings", entity: "Organization", entityId: ctx.organizationId });
}

export const profileInput = z.object({ name: z.string().trim().min(2).max(120), locale: z.enum(["de", "en", "pt"]) });

export async function updateProfile(ctx: Ctx, raw: unknown) {
  const d = profileInput.parse(raw);
  await prisma.user.update({ where: { id: ctx.userId }, data: d });
}

export async function changePassword(ctx: Ctx, current: string, next: string) {
  if (next.length < MIN_PASSWORD || next.length > 200) throw new AppError("WEAK_PASSWORD", 422);
  const u = await prisma.user.findUniqueOrThrow({ where: { id: ctx.userId } });
  if (!(await verifyPassword(u.passwordHash, current))) throw new AppError("WRONG_PASSWORD", 422);
  await prisma.$transaction([
    prisma.user.update({ where: { id: u.id }, data: { passwordHash: await hashPassword(next) } }),
    prisma.session.deleteMany({ where: { userId: u.id, id: { not: ctx.sessionId } } }),
  ]);
  await audit({ organizationId: ctx.organizationId, actorUserId: ctx.userId, action: "user.password_change" });
}
