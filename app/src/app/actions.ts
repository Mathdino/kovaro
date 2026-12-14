"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { ZodError } from "zod";
import type { ActionResult } from "@/components/client";
import { AppError } from "@/lib/errors";
import { destroySession, requireApi } from "@/lib/auth/session";
import { enforce } from "@/lib/auth/rate-limit";
import { getT, LANG_COOKIE } from "@/lib/i18n/server";
import { LOCALES, type Locale } from "@/lib/i18n/messages";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import * as authSvc from "@/modules/auth/service";
import * as props from "@/modules/properties/service";
import * as listings from "@/modules/properties/listings";
import * as blocks from "@/modules/availability/service";
import * as reservations from "@/modules/reservations/service";
import * as finance from "@/modules/finance/service";
import * as orgs from "@/modules/organizations/service";
import { syncAllDue, syncListing } from "@/modules/integrations/sync/sync";

const str = (fd: FormData, k: string) => (fd.get(k) as string | null) ?? undefined;

/** Executa e traduz erros em mensagem estável (sem stack, sem segredo). */
async function act(fn: () => Promise<ActionResult | void>, okMessage?: string, revalidate: string[] = ["/dashboard"]): Promise<ActionResult> {
  const { m } = await getT();
  try {
    const r = await fn();
    for (const p of revalidate) revalidatePath(p, "layout");
    return r ?? { ok: true, message: okMessage ?? m.common.saved };
  } catch (e) {
    if (e instanceof ZodError) return { ok: false, message: m.errors.VALIDATION, fields: e.issues.map((i) => String(i.path[0])) };
    if (e instanceof AppError) {
      const msg = (m.errors as Record<string, string>)[e.code] ?? (e.status === 403 ? m.common.forbidden : e.status === 404 ? m.common.notFound : m.common.error);
      return { ok: false, message: msg };
    }
    logger.error({ err: (e as Error).message }, "action failed");
    return { ok: false, message: m.common.error };
  }
}

/* ---------- Autenticação ---------- */

export async function loginAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { m } = await getT();
  const r = await authSvc.login({ email: str(fd, "email"), password: str(fd, "password") });
  if (!r.ok) return { ok: false, message: r.error === "RATE_LIMITED" ? m.errors.RATE_LIMITED : m.auth.invalid };
  redirect("/dashboard");
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}

export async function acceptInviteAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { m } = await getT();
  const r = await authSvc.acceptInvitation({ token: str(fd, "token"), name: str(fd, "name") || undefined, password: str(fd, "password") ?? "" });
  if (!r.ok) {
    const msg = r.error === "INVALID_TOKEN" ? m.auth.tokenInvalid : r.error === "WEAK_PASSWORD" ? m.errors.WEAK_PASSWORD : r.error === "WRONG_PASSWORD" ? m.auth.invalid : m.errors.VALIDATION;
    return { ok: false, message: msg };
  }
  redirect("/dashboard");
}

export async function requestResetAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { m } = await getT();
  await authSvc.requestPasswordReset(str(fd, "email") ?? "");
  return { ok: true, message: m.auth.resetSent };
}

export async function resetPasswordAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { m } = await getT();
  const r = await authSvc.resetPassword(str(fd, "token") ?? "", str(fd, "password") ?? "");
  if (!r.ok) return { ok: false, message: r.error === "WEAK_PASSWORD" ? m.errors.WEAK_PASSWORD : m.auth.tokenInvalid };
  return { ok: true, message: m.auth.resetDone };
}

export async function setLanguageAction(fd: FormData) {
  const lang = str(fd, "lang") as Locale;
  if (!LOCALES.includes(lang)) return;
  (await cookies()).set(LANG_COOKIE, lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  const ctx = await import("@/lib/auth/session").then((s) => s.getCtx());
  if (ctx) await prisma.user.update({ where: { id: ctx.userId }, data: { locale: lang } });
  revalidatePath("/", "layout");
}

/* ---------- Imóveis e anúncios ---------- */

export async function createPropertyAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  let id = "";
  const r = await act(async () => {
    const ctx = await requireApi("property:write");
    const p = await props.createProperty(ctx, { name: str(fd, "name"), nickname: str(fd, "nickname"), timezone: str(fd, "timezone"), address: str(fd, "address") });
    id = p.id;
  });
  if (r?.ok && id) redirect(`/dashboard/imoveis/${id}?created=1`);
  return r;
}

export async function updatePropertyAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  return act(async () => {
    const ctx = await requireApi("property:write");
    await props.updateProperty(ctx, str(fd, "id") ?? "", { name: str(fd, "name"), nickname: str(fd, "nickname"), timezone: str(fd, "timezone"), address: str(fd, "address") });
  });
}

export async function setPropertyStatusAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  return act(async () => {
    const ctx = await requireApi("property:write");
    const s = str(fd, "status");
    if (s !== "ACTIVE" && s !== "INACTIVE" && s !== "ARCHIVED") throw new AppError("VALIDATION", 422);
    await props.setPropertyStatus(ctx, str(fd, "id") ?? "", s);
  });
}

export async function createListingAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  return act(async () => {
    const ctx = await requireApi("listing:write");
    const l = await listings.createListing(ctx, str(fd, "propertyId") ?? "", { channel: str(fd, "channel"), label: str(fd, "label"), externalListingId: str(fd, "externalListingId"), icalImportUrl: str(fd, "icalImportUrl") });
    if (l.icalImportUrlEncrypted) await syncListing(l.id, "manual");
  });
}

export async function updateListingUrlAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  return act(async () => {
    const ctx = await requireApi("listing:write");
    const id = str(fd, "id") ?? "";
    const url = str(fd, "icalImportUrl")?.trim() || null;
    await listings.updateListingUrl(ctx, id, url);
    if (url) await syncListing(id, "manual");
  });
}

export async function listingToggleAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  return act(async () => {
    const ctx = await requireApi("listing:write");
    await listings.setListingActive(ctx, str(fd, "id") ?? "", str(fd, "active") === "true");
  });
}

export async function rotateFeedAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  return act(async () => {
    const ctx = await requireApi("listing:write");
    await listings.rotateFeedToken(ctx, str(fd, "id") ?? "");
  });
}

export async function deleteListingAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  return act(async () => {
    const ctx = await requireApi("listing:write");
    await listings.deleteListing(ctx, str(fd, "id") ?? "");
  });
}

export async function syncListingAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { m } = await getT();
  return act(async () => {
    const ctx = await requireApi("sync:run");
    const l = await listings.ownedListing(ctx, str(fd, "id") ?? "");
    await enforce(`sync:listing:${l.id}`, 4, 60_000);
    const r = await syncListing(l.id, "manual");
    if (r.status === "SKIPPED") return { ok: false, message: m.properties.syncSkipped };
    if (r.status === "FAILED") return { ok: false, message: (m.errors as Record<string, string>)[r.errorCode] ?? m.common.error };
    return { ok: true, message: m.properties.syncQueued };
  });
}

export async function syncAllAction(_: ActionResult): Promise<ActionResult> {
  const { m } = await getT();
  return act(async () => {
    const ctx = await requireApi("sync:run");
    await enforce(`sync:org:${ctx.organizationId}`, 2, 60_000);
    const ids = await prisma.channelListing.findMany({ where: { organizationId: ctx.organizationId, active: true, icalImportUrlEncrypted: { not: null }, property: { syncMode: "ICAL", status: { not: "ARCHIVED" } } }, select: { id: true } });
    for (const { id } of ids) await syncListing(id, "manual");
    return { ok: true, message: m.properties.syncQueued };
  });
}

/* ---------- Bloqueios, reservas ---------- */

export async function createBlockAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { m } = await getT();
  return act(async () => {
    const ctx = await requireApi("block:write");
    await blocks.createBlock(ctx, { propertyId: str(fd, "propertyId"), startDate: str(fd, "startDate"), endDate: str(fd, "endDate"), reason: str(fd, "reason") });
  }, m.calendar.blocked);
}

export async function deleteBlockAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  return act(async () => {
    const ctx = await requireApi("block:write");
    await blocks.deleteBlock(ctx, str(fd, "id") ?? "");
  });
}

export async function updateReservationAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  return act(async () => {
    const ctx = await requireApi("reservation:write");
    await reservations.updateReservationManual(ctx, str(fd, "id") ?? "", { guestName: str(fd, "guestName"), totalAmount: str(fd, "totalAmount"), notes: str(fd, "notes") });
  });
}

export async function resolveIssueAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  return act(async () => {
    const ctx = await requireApi("sync:run");
    const r = await prisma.syncIssue.updateMany({ where: { id: str(fd, "id") ?? "", organizationId: ctx.organizationId, resolvedAt: null }, data: { resolvedAt: new Date() } });
    if (!r.count) throw new AppError("NOT_FOUND", 404);
  });
}

/* ---------- Financeiro ---------- */

export async function createFinanceAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  return act(async () => {
    const ctx = await requireApi("finance:write");
    await finance.createFinance(ctx, { propertyId: str(fd, "propertyId"), kind: str(fd, "kind"), date: str(fd, "date"), amount: str(fd, "amount"), description: str(fd, "description") });
  });
}

export async function deleteFinanceAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  return act(async () => {
    const ctx = await requireApi("finance:write");
    await finance.deleteFinance(ctx, str(fd, "id") ?? "");
  });
}

/* ---------- Equipe e configurações ---------- */

export async function inviteAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  return act(async () => {
    const ctx = await requireApi("team:manage");
    const r = await orgs.createInvitation(ctx, { email: str(fd, "email"), role: str(fd, "role") });
    const { m } = await getT();
    return { ok: true, message: m.common.saved, link: r.link };
  });
}

export async function revokeInviteAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  return act(async () => {
    const ctx = await requireApi("team:manage");
    await orgs.revokeInvitation(ctx, str(fd, "id") ?? "");
  });
}

export async function changeRoleAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  return act(async () => {
    const ctx = await requireApi("team:manage");
    const role = str(fd, "role");
    if (role !== "OWNER" && role !== "MANAGER" && role !== "VIEWER") throw new AppError("VALIDATION", 422);
    await orgs.changeRole(ctx, str(fd, "userId") ?? "", role);
  });
}

export async function removeMemberAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  return act(async () => {
    const ctx = await requireApi("team:manage");
    await orgs.removeMember(ctx, str(fd, "userId") ?? "");
  });
}

export async function resetLinkAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  return act(async () => {
    const ctx = await requireApi("team:manage");
    const link = await orgs.createResetLinkFor(ctx, str(fd, "userId") ?? "");
    const { m } = await getT();
    return { ok: true, message: m.common.saved, link };
  });
}

export async function orgSettingsAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  return act(async () => {
    const ctx = await requireApi("org:settings");
    await orgs.updateOrgSettings(ctx, { name: str(fd, "name"), defaultLocale: str(fd, "defaultLocale"), currency: str(fd, "currency"), timezone: str(fd, "timezone") });
  });
}

export async function profileAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  return act(async () => {
    const ctx = await requireApi();
    await orgs.updateProfile(ctx, { name: str(fd, "name"), locale: str(fd, "locale") });
  }, undefined, ["/"]);
}

export async function passwordAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { m } = await getT();
  return act(async () => {
    const ctx = await requireApi();
    await orgs.changePassword(ctx, str(fd, "current") ?? "", str(fd, "next") ?? "");
  }, m.settings.passwordChanged);
}

export async function adminSyncAllAction(): Promise<void> {
  const ctx = await requireApi();
  if (!ctx.isPlatformAdmin) throw new AppError("FORBIDDEN", 403);
  await syncAllDue({ force: true, trigger: "cron" });
  revalidatePath("/admin/operacoes");
}
