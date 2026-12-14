import "server-only";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sha256Hex } from "@/lib/crypto";
import { hashPassword, MIN_PASSWORD, verifyPassword } from "@/lib/auth/password";
import { clearLimit, hit } from "@/lib/auth/rate-limit";
import { createSession } from "@/lib/auth/session";
import { getRequestMeta } from "@/lib/request";
import { audit } from "@/lib/audit";
import { logger } from "@/lib/logger";
import { isProduction } from "@/lib/env";
import { issueResetToken } from "../organizations/service";

export const loginInput = z.object({ email: z.string().trim().toLowerCase().email().max(200), password: z.string().min(1).max(200) });

/** Resultado genérico: nunca revela se o e-mail existe. */
export async function login(raw: unknown): Promise<{ ok: true } | { ok: false; error: "INVALID" | "RATE_LIMITED" }> {
  const parsed = loginInput.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "INVALID" };
  const { email, password } = parsed.data;
  const { ipAddress } = await getRequestMeta();
  const ipOk = await hit(`login:ip:${ipAddress ?? "?"}`, 30, 15 * 60_000);
  const emailOk = await hit(`login:email:${sha256Hex(email)}`, 8, 15 * 60_000);
  if (!ipOk || !emailOk) return { ok: false, error: "RATE_LIMITED" };

  const user = await prisma.user.findUnique({ where: { email }, include: { memberships: { orderBy: { createdAt: "asc" } } } });
  const valid = await verifyPassword(user?.passwordHash, password);
  if (!user || !valid || user.disabledAt || user.memberships.length === 0) {
    await audit({ action: "auth.login_failed", ipAddress, details: { emailHash: sha256Hex(email).slice(0, 16) } });
    return { ok: false, error: "INVALID" };
  }
  await clearLimit(`login:email:${sha256Hex(email)}`);
  const orgId = user.memberships[0].organizationId;
  await createSession(user.id, orgId);
  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await audit({ organizationId: orgId, actorUserId: user.id, action: "auth.login", ipAddress });
  return { ok: true };
}

/** Convite válido = não usado, não revogado, não expirado. */
export async function findInvitation(token: string) {
  if (!/^[A-Za-z0-9_-]{30,80}$/.test(token)) return null;
  const inv = await prisma.invitation.findUnique({ where: { tokenHash: sha256Hex(token) }, include: { organization: { select: { name: true, defaultLocale: true } } } });
  if (!inv || inv.acceptedAt || inv.revokedAt || inv.expiresAt < new Date()) return null;
  const existing = await prisma.user.findUnique({ where: { email: inv.email }, select: { id: true } });
  return { ...inv, userExists: Boolean(existing) };
}

export const acceptInput = z.object({
  token: z.string(),
  name: z.string().trim().min(2).max(120).optional(),
  password: z.string().min(MIN_PASSWORD).max(200),
});

/**
 * Aceite em transação: marca o convite como usado com updateMany condicional (uso único mesmo com
 * cliques simultâneos), cria/vincula o usuário e abre a sessão.
 */
export async function acceptInvitation(raw: unknown): Promise<{ ok: true } | { ok: false; error: "INVALID_TOKEN" | "WEAK_PASSWORD" | "NAME_REQUIRED" | "WRONG_PASSWORD" }> {
  const parsed = acceptInput.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues.some((i) => i.path[0] === "password") ? "WEAK_PASSWORD" : "NAME_REQUIRED" };
  const { token, name, password } = parsed.data;
  const inv = await findInvitation(token);
  if (!inv) return { ok: false, error: "INVALID_TOKEN" };
  const existing = await prisma.user.findUnique({ where: { email: inv.email } });
  if (existing) {
    // Conta já existe: confirma a senha atual dela (não redefine).
    if (!(await verifyPassword(existing.passwordHash, password))) return { ok: false, error: "WRONG_PASSWORD" };
  } else if (!name) return { ok: false, error: "NAME_REQUIRED" };

  const passwordHash = existing ? null : await hashPassword(password);
  const userId = await prisma.$transaction(async (tx) => {
    const used = await tx.invitation.updateMany({ where: { id: inv.id, acceptedAt: null, revokedAt: null, expiresAt: { gt: new Date() } }, data: { acceptedAt: new Date() } });
    if (used.count !== 1) return null;
    const u = existing ?? (await tx.user.create({ data: { email: inv.email, name: name!, passwordHash, locale: inv.organization.defaultLocale } }));
    await tx.membership.upsert({
      where: { userId_organizationId: { userId: u.id, organizationId: inv.organizationId } },
      create: { userId: u.id, organizationId: inv.organizationId, role: inv.role },
      update: { role: inv.role },
    });
    return u.id;
  });
  if (!userId) return { ok: false, error: "INVALID_TOKEN" };
  await createSession(userId, inv.organizationId);
  await audit({ organizationId: inv.organizationId, actorUserId: userId, action: "invitation.accept", entity: "Invitation", entityId: inv.id });
  return { ok: true };
}

/** Sempre a mesma resposta. Sem provedor de e-mail configurado, o link só aparece no log do servidor em DEV. */
export async function requestPasswordReset(rawEmail: string) {
  const email = z.string().trim().toLowerCase().email().safeParse(rawEmail);
  if (!email.success) return;
  const { ipAddress } = await getRequestMeta();
  if (!(await hit(`reset:ip:${ipAddress ?? "?"}`, 5, 15 * 60_000))) return;
  const user = await prisma.user.findUnique({ where: { email: email.data } });
  if (!user || user.disabledAt) return;
  const link = await issueResetToken(user.id);
  await audit({ actorUserId: user.id, action: "auth.reset_requested", ipAddress });
  if (!isProduction) logger.info({ resetLink: link }, "DEV: link de redefinição (sem provedor de e-mail configurado)");
  // TODO produção: enviar por e-mail transacional (SMTP/provedor) — pendente de configuração.
}

export async function findReset(token: string) {
  if (!/^[A-Za-z0-9_-]{30,80}$/.test(token)) return null;
  const r = await prisma.passwordReset.findUnique({ where: { tokenHash: sha256Hex(token) } });
  if (!r || r.usedAt || r.expiresAt < new Date()) return null;
  return r;
}

export async function resetPassword(token: string, password: string): Promise<{ ok: boolean; error?: "INVALID_TOKEN" | "WEAK_PASSWORD" }> {
  if (password.length < MIN_PASSWORD || password.length > 200) return { ok: false, error: "WEAK_PASSWORD" };
  const r = await findReset(token);
  if (!r) return { ok: false, error: "INVALID_TOKEN" };
  const passwordHash = await hashPassword(password);
  const done = await prisma.$transaction(async (tx) => {
    const used = await tx.passwordReset.updateMany({ where: { id: r.id, usedAt: null }, data: { usedAt: new Date() } });
    if (used.count !== 1) return false;
    await tx.user.update({ where: { id: r.userId }, data: { passwordHash } });
    await tx.session.deleteMany({ where: { userId: r.userId } });
    return true;
  });
  if (!done) return { ok: false, error: "INVALID_TOKEN" };
  await audit({ actorUserId: r.userId, action: "auth.password_reset" });
  return { ok: true };
}
