import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Locale, Role } from "@/generated/prisma/enums";
import { prisma } from "../prisma";
import { isProduction } from "../env";
import { randomToken, sha256Hex } from "../crypto";
import { getRequestMeta } from "../request";
import { ForbiddenError, UnauthorizedError } from "../errors";
import { can, type Permission } from "./rbac";

/*
 * Sessão em banco: cookie HttpOnly/SameSite=Lax com token aleatório; o banco guarda só o SHA-256.
 * Máximo absoluto 7 dias, inatividade 12 h. Usuário desativado ou sem vínculo derruba a sessão.
 */
export const SESSION_COOKIE = isProduction ? "__Host-kovaro.sid" : "kovaro.sid";
const ABSOLUTE_MS = 7 * 24 * 3_600_000;
const IDLE_MS = 12 * 3_600_000;
const TOUCH_MS = 5 * 60_000;

export type Ctx = {
  userId: string;
  sessionId: string;
  organizationId: string;
  organizationName: string;
  orgTimezone: string;
  currency: string;
  role: Role;
  name: string;
  email: string;
  locale: Locale;
  isPlatformAdmin: boolean;
};

export async function createSession(userId: string, organizationId: string) {
  const token = randomToken(32);
  const { ipAddress, userAgent } = await getRequestMeta();
  const expiresAt = new Date(Date.now() + ABSOLUTE_MS);
  await prisma.session.create({ data: { tokenHash: sha256Hex(token), userId, organizationId, expiresAt, ipAddress, userAgent } });
  (await cookies()).set(SESSION_COOKIE, token, { httpOnly: true, secure: isProduction, sameSite: "lax", path: "/", expires: expiresAt });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await prisma.session.deleteMany({ where: { tokenHash: sha256Hex(token) } });
  jar.delete(SESSION_COOKIE);
}

/** Sessão atual (memorizada por requisição). null = não autenticado. */
export const getCtx = cache(async (): Promise<Ctx | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const s = await prisma.session.findUnique({
    where: { tokenHash: sha256Hex(token) },
    include: { user: { include: { memberships: { include: { organization: true } } } } },
  });
  if (!s) return null;
  const now = Date.now();
  if (s.expiresAt.getTime() < now || now - s.lastSeenAt.getTime() > IDLE_MS || s.user.disabledAt) {
    await prisma.session.delete({ where: { id: s.id } }).catch(() => undefined);
    return null;
  }
  const m = s.user.memberships.find((x) => x.organizationId === s.organizationId);
  if (!m) return null;
  if (now - s.lastSeenAt.getTime() > TOUCH_MS) {
    await prisma.session.update({ where: { id: s.id }, data: { lastSeenAt: new Date() } }).catch(() => undefined);
  }
  return {
    userId: s.userId,
    sessionId: s.id,
    organizationId: m.organizationId,
    organizationName: m.organization.name,
    orgTimezone: m.organization.timezone,
    currency: m.organization.currency,
    role: m.role,
    name: s.user.name,
    email: s.user.email,
    locale: s.user.locale ?? m.organization.defaultLocale,
    isPlatformAdmin: s.user.isPlatformAdmin,
  };
});

/** Páginas: sem sessão → /login. */
export async function requireUser(): Promise<Ctx> {
  const ctx = await getCtx();
  if (!ctx) redirect("/login");
  return ctx;
}

/** Páginas: sem permissão → painel. */
export async function requirePage(p: Permission): Promise<Ctx> {
  const ctx = await requireUser();
  if (!can(ctx.role, p)) redirect("/dashboard?denied=1");
  return ctx;
}

/** Services/API: lança erro. */
export function assertCan(ctx: Pick<Ctx, "role">, p: Permission) {
  if (!can(ctx.role, p)) throw new ForbiddenError();
}

export async function requireApi(p?: Permission): Promise<Ctx> {
  const ctx = await getCtx();
  if (!ctx) throw new UnauthorizedError();
  if (p) assertCan(ctx, p);
  return ctx;
}
