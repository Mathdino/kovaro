import "server-only";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { assertCan, type Ctx } from "@/lib/auth/session";
import { AppError, NotFoundError } from "@/lib/errors";
import { decrypt, encrypt, maskUrl, randomToken, sha256Hex } from "@/lib/crypto";
import { env } from "@/lib/env";
import { audit } from "@/lib/audit";
import { FeedError, validateFeedUrl } from "../integrations/ical/reader";
import { getProperty, isUuid } from "./service";

export const listingInput = z.object({
  channel: z.enum(["AIRBNB", "BOOKING"]),
  label: z.string().trim().max(80).optional().transform((v) => v || null),
  externalListingId: z.string().trim().max(80).optional().transform((v) => v || null),
  icalImportUrl: z.string().trim().max(2000).optional().transform((v) => v || null),
});

function newFeedToken() {
  const token = randomToken(32);
  return { feedTokenHash: sha256Hex(token), feedTokenEncrypted: encrypt(token) };
}

export const feedUrl = (token: string) => `${env.APP_BASE_URL.replace(/\/$/, "")}/api/calendars/${token}`;

function checkUrl(url: string, channel: "AIRBNB" | "BOOKING") {
  try {
    return validateFeedUrl(url, channel);
  } catch (e) {
    throw new AppError(e instanceof FeedError ? e.code : "INVALID_URL", 422);
  }
}

export async function ownedListing(ctx: Ctx, listingId: string) {
  if (!isUuid(listingId)) throw new NotFoundError();
  const l = await prisma.channelListing.findFirst({ where: { id: listingId, organizationId: ctx.organizationId } });
  if (!l) throw new NotFoundError();
  return l;
}

export async function createListing(ctx: Ctx, propertyId: string, raw: unknown) {
  assertCan(ctx, "listing:write");
  const prop = await getProperty(ctx, propertyId);
  const data = listingInput.parse(raw);
  const url = data.icalImportUrl ? checkUrl(data.icalImportUrl, data.channel) : null;
  const tok = newFeedToken();
  const l = await prisma.channelListing.create({
    data: {
      organizationId: ctx.organizationId,
      propertyId: prop.id,
      channel: data.channel,
      label: data.label,
      externalListingId: data.externalListingId,
      icalImportUrlEncrypted: url ? encrypt(url.toString()) : null,
      icalImportHost: url?.host ?? null,
      status: url ? "DEGRADED" : "NOT_CONFIGURED",
      ...tok,
    },
  });
  await audit({ organizationId: ctx.organizationId, actorUserId: ctx.userId, action: "listing.create", entity: "ChannelListing", entityId: l.id, details: { channel: data.channel } });
  return l;
}

export async function updateListingUrl(ctx: Ctx, listingId: string, rawUrl: string | null) {
  assertCan(ctx, "listing:write");
  const l = await ownedListing(ctx, listingId);
  const url = rawUrl ? checkUrl(rawUrl, l.channel) : null;
  await prisma.channelListing.update({
    where: { id: l.id },
    data: { icalImportUrlEncrypted: url ? encrypt(url.toString()) : null, icalImportHost: url?.host ?? null, status: url ? "DEGRADED" : "NOT_CONFIGURED", consecutiveFailures: 0, lastErrorCode: null },
  });
  await audit({ organizationId: ctx.organizationId, actorUserId: ctx.userId, action: "listing.url", entity: "ChannelListing", entityId: l.id, details: { host: url?.host ?? null } });
}

export async function setListingActive(ctx: Ctx, listingId: string, active: boolean) {
  assertCan(ctx, "listing:write");
  const l = await ownedListing(ctx, listingId);
  await prisma.channelListing.update({ where: { id: l.id }, data: { active, status: active ? (l.icalImportUrlEncrypted ? "DEGRADED" : "NOT_CONFIGURED") : "DISABLED" } });
  await audit({ organizationId: ctx.organizationId, actorUserId: ctx.userId, action: active ? "listing.enable" : "listing.disable", entity: "ChannelListing", entityId: l.id });
}

/** Revoga o link antigo na hora; o canal precisa receber o novo link. */
export async function rotateFeedToken(ctx: Ctx, listingId: string) {
  assertCan(ctx, "listing:write");
  const l = await ownedListing(ctx, listingId);
  await prisma.channelListing.update({ where: { id: l.id }, data: { ...newFeedToken(), feedRotatedAt: new Date() } });
  await audit({ organizationId: ctx.organizationId, actorUserId: ctx.userId, action: "listing.rotate_feed", entity: "ChannelListing", entityId: l.id });
}

export async function deleteListing(ctx: Ctx, listingId: string) {
  assertCan(ctx, "listing:write");
  const l = await ownedListing(ctx, listingId);
  await prisma.channelListing.delete({ where: { id: l.id } });
  await audit({ organizationId: ctx.organizationId, actorUserId: ctx.userId, action: "listing.delete", entity: "ChannelListing", entityId: l.id });
}

type ListingRow = {
  id: string; channel: "AIRBNB" | "BOOKING"; label: string | null; externalListingId: string | null; icalImportUrlEncrypted: string | null;
  feedTokenEncrypted: string; feedRotatedAt: Date; active: boolean; status: string; consecutiveFailures: number; lastAttemptAt: Date | null;
  lastSuccessfulSyncAt: Date | null; lastChangedAt: Date | null; lastErrorCode: string | null; lastEventCount: number | null;
};

/** Visão segura para a UI: link do feed só para OWNER/MANAGER; URL de entrada sempre mascarada. */
export function listingView(ctx: Ctx, l: ListingRow) {
  const canSee = ctx.role === "OWNER" || ctx.role === "MANAGER";
  let importUrlMasked: string | null = null;
  if (l.icalImportUrlEncrypted) {
    try { importUrlMasked = maskUrl(decrypt(l.icalImportUrlEncrypted)); } catch { importUrlMasked = "…"; }
  }
  return {
    id: l.id, channel: l.channel, label: l.label, externalListingId: l.externalListingId, active: l.active, status: l.status,
    consecutiveFailures: l.consecutiveFailures, lastAttemptAt: l.lastAttemptAt, lastSuccessfulSyncAt: l.lastSuccessfulSyncAt,
    lastChangedAt: l.lastChangedAt, lastErrorCode: l.lastErrorCode, lastEventCount: l.lastEventCount, feedRotatedAt: l.feedRotatedAt,
    importUrlMasked,
    feedUrl: canSee ? feedUrl(decrypt(l.feedTokenEncrypted)) : null,
  };
}
export type ListingView = ReturnType<typeof listingView>;
