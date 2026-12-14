import "server-only";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { addDays, toISODate, todayIn } from "@/lib/dates";
import { sha256Hex } from "@/lib/crypto";
import { feedEtag, renderCalendar, type FeedItem } from "./exporter";

/*
 * Conteúdo do feed de SAÍDA de um anúncio (destino = canal do anúncio):
 *  · bloqueios manuais ativos;
 *  · reservas/bloqueios de OUTROS canais (nunca republica o que veio do próprio destino);
 *  · ecos suprimidos (isEcho), cancelados fora.
 */
export async function buildFeedItems(listing: { id: string; propertyId: string; channel: "AIRBNB" | "BOOKING" }, timezone: string): Promise<{ items: FeedItem[]; lastModified: Date }> {
  const from = new Date(addDays(todayIn(timezone), -30) + "T00:00:00Z");
  const [blocks, res] = await Promise.all([
    prisma.availabilityBlock.findMany({ where: { propertyId: listing.propertyId, deletedAt: null, endDate: { gt: from } }, select: { id: true, startDate: true, endDate: true, updatedAt: true } }),
    prisma.reservation.findMany({
      where: {
        propertyId: listing.propertyId,
        status: { in: ["ACTIVE", "UNKNOWN_BLOCK"] },
        isEcho: false,
        sourceChannel: { not: listing.channel },
        checkOutDate: { gt: from },
        externalRefs: { none: { channelListingId: listing.id } },
      },
      select: { id: true, checkInDate: true, checkOutDate: true, updatedAt: true },
    }),
  ]);
  const items: FeedItem[] = [
    ...blocks.map((b) => ({ uid: "blk-" + b.id, start: toISODate(b.startDate), end: toISODate(b.endDate) })),
    ...res.map((r) => ({ uid: "res-" + r.id, start: toISODate(r.checkInDate), end: toISODate(r.checkOutDate) })),
  ];
  const times = [...blocks, ...res].map((x) => x.updatedAt.getTime());
  return { items, lastModified: new Date(times.length ? Math.max(...times) : 0) };
}

export async function renderFeedByToken(token: string) {
  if (!/^[A-Za-z0-9_-]{30,80}$/.test(token)) return null;
  const listing = await prisma.channelListing.findUnique({
    where: { feedTokenHash: sha256Hex(token) },
    select: { id: true, propertyId: true, channel: true, active: true, property: { select: { name: true, timezone: true, status: true, syncMode: true } } },
  });
  if (!listing || !listing.active || listing.property.status === "ARCHIVED" || listing.property.syncMode !== "ICAL") return null;
  const { items, lastModified } = await buildFeedItems(listing, listing.property.timezone);
  const domain = new URL(env.APP_BASE_URL).hostname || "kovaro";
  const body = renderCalendar(items, { calName: `KOVARO ${listing.channel === "AIRBNB" ? "→ Airbnb" : "→ Booking.com"}`, dtstamp: lastModified.getTime() ? lastModified : new Date(0), domain });
  return { body, etag: feedEtag(items), lastModified };
}
