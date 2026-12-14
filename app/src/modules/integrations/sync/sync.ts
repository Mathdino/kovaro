import "server-only";
import { prisma, type Prisma } from "@/lib/prisma";
import { decrypt } from "@/lib/crypto";
import { logger } from "@/lib/logger";
import { env } from "@/lib/env";
import { addDays, fromISODate, toISODate, todayIn } from "@/lib/dates";
import { fetchIcs, FeedError } from "../ical/reader";
import { IcsParseError, parseIcs, type ParsedEvent } from "../ical/parser";
import { refreshPropertyState } from "./conflict";
import { applyReconciliation, MISSING_READS_TO_CANCEL } from "./reconciliation";

/*
 * Job de importação iCal (especificação 6.2). Uma execução por anúncio:
 * lock → SyncRun → GET seguro → parse → upsert idempotente → ausentes como suspeitos → conflitos → status.
 * Em qualquer falha, o snapshot anterior fica intacto e um alerta é aberto.
 */

const LOCK_MS = 5 * 60_000;
const WINDOW_PAST_DAYS = 60;
const WINDOW_FUTURE_DAYS = 540;

export type SyncStats = { read: number; inserted: number; updated: number; cancelled: number; unchanged: number; duplicates: number; suspect: number; echoes: number; skipped: number; durationMs: number };

type ListingRow = Prisma.ChannelListingGetPayload<{ include: { property: { select: { id: true; organizationId: true; timezone: true; syncMode: true; status: true } } } }>;

async function acquireLock(listingId: string): Promise<boolean> {
  const now = new Date();
  const r = await prisma.channelListing.updateMany({
    where: { id: listingId, OR: [{ syncLockedUntil: null }, { syncLockedUntil: { lt: now } }] },
    data: { syncLockedUntil: new Date(now.getTime() + LOCK_MS) },
  });
  return r.count === 1;
}

const releaseLock = (listingId: string) => prisma.channelListing.update({ where: { id: listingId }, data: { syncLockedUntil: null } }).catch(() => undefined);

async function openIssue(l: ListingRow, type: "SYNC_FAILURE" | "INVALID_FEED" | "EMPTY_FEED", severity: "WARNING" | "CRITICAL", details: Prisma.InputJsonValue) {
  await prisma.syncIssue.upsert({
    where: { propertyId_type_dedupeKey: { propertyId: l.propertyId, type, dedupeKey: l.id } },
    create: { organizationId: l.organizationId, propertyId: l.propertyId, type, severity, dedupeKey: l.id, details },
    update: { severity, details, resolvedAt: null },
  });
}

async function resolveListingIssues(l: ListingRow) {
  await prisma.syncIssue.updateMany({
    where: { propertyId: l.propertyId, dedupeKey: l.id, type: { in: ["SYNC_FAILURE", "INVALID_FEED", "EMPTY_FEED", "STALE_FEED"] }, resolvedAt: null },
    data: { resolvedAt: new Date() },
  });
}

async function failRun(l: ListingRow, runId: string, code: string, httpStatus: number | undefined, started: number) {
  const failures = l.consecutiveFailures + 1;
  const status = failures >= 3 ? "ERROR" : "DEGRADED";
  await prisma.$transaction([
    prisma.syncRun.update({ where: { id: runId }, data: { status: "FAILED", finishedAt: new Date(), errorCode: code, httpStatus: httpStatus ?? null, stats: { durationMs: Date.now() - started } } }),
    prisma.channelListing.update({ where: { id: l.id }, data: { status, consecutiveFailures: failures, lastAttemptAt: new Date(), lastErrorCode: code } }),
  ]);
  const type = code === "NOT_ICALENDAR" ? "INVALID_FEED" : code === "UNEXPECTED_EMPTY" ? "EMPTY_FEED" : "SYNC_FAILURE";
  await openIssue(l, type, failures >= 3 ? "CRITICAL" : "WARNING", { channel: l.channel, errorCode: code, httpStatus: httpStatus ?? null, failures, host: l.icalImportHost });
  logger.warn({ listingId: l.id, propertyId: l.propertyId, channel: l.channel, host: l.icalImportHost, code, httpStatus, failures, durationMs: Date.now() - started }, "ical sync failed");
}

/** Aplica os eventos de um feed já interpretado. Exportado para os testes de aceitação. */
export async function applyFeedEvents(l: Pick<ListingRow, "id" | "organizationId" | "propertyId" | "channel">, events: ParsedEvent[], today: string): Promise<Omit<SyncStats, "durationMs" | "skipped" | "read" | "echoes">> {
  const stats = { inserted: 0, updated: 0, cancelled: 0, unchanged: 0, duplicates: 0, suspect: 0 };
  const now = new Date();
  await prisma.$transaction(async (tx) => {
    const refs = await tx.reservationExternalRef.findMany({
      where: { provider: "ICAL", scopeKey: l.id },
      include: { reservation: { select: { id: true, checkInDate: true, checkOutDate: true, status: true, missingCount: true, missingSince: true } } },
    });
    const byKey = new Map(refs.map((r) => [`${r.externalId}|${r.instanceKey}`, r]));
    const seen = new Set<string>();

    for (const ev of events) {
      const key = `${ev.uid}|${ev.instanceKey}`;
      if (seen.has(key)) { stats.duplicates++; continue; }
      seen.add(key);
      const ref = byKey.get(key);
      const checkIn = fromISODate(ev.start), checkOut = fromISODate(ev.end);
      if (ref) {
        const r = ref.reservation;
        const same = toISODate(r.checkInDate) === ev.start && toISODate(r.checkOutDate) === ev.end && r.status === ev.state;
        if (same) {
          if (r.missingCount || r.missingSince) await tx.reservation.update({ where: { id: r.id }, data: { missingCount: 0, missingSince: null, lastReceivedAt: now } });
          else await tx.reservation.update({ where: { id: r.id }, data: { lastReceivedAt: now } });
          stats.unchanged++;
          continue;
        }
        const before = { checkIn: toISODate(r.checkInDate), checkOut: toISODate(r.checkOutDate), status: r.status };
        const after = { checkIn: ev.start, checkOut: ev.end, status: ev.state };
        await tx.reservation.update({
          where: { id: r.id },
          data: {
            checkInDate: checkIn, checkOutDate: checkOut, status: ev.state, missingCount: 0, missingSince: null, lastReceivedAt: now,
            ...(ev.state === "CANCELLED" ? { cancelledAt: now, cancelReason: "STATUS_CANCELLED" } : { cancelledAt: null, cancelReason: null }),
          },
        });
        await tx.reservationChange.create({ data: { reservationId: r.id, kind: ev.state === "CANCELLED" ? "CANCELLED" : r.status === "CANCELLED" ? "REACTIVATED" : "UPDATED", before, after, reason: "ICAL_IMPORT" } });
        if (ev.state === "CANCELLED") stats.cancelled++; else stats.updated++;
        continue;
      }
      if (ev.state === "CANCELLED") { stats.unchanged++; continue; } // cancelamento de algo que nunca vimos: nada a fazer
      const res = await tx.reservation.create({
        data: {
          organizationId: l.organizationId, propertyId: l.propertyId, sourceChannel: l.channel, sourceProvider: "ICAL",
          checkInDate: checkIn, checkOutDate: checkOut, status: ev.state, isEcho: ev.echoHint, lastReceivedAt: now,
        },
      });
      await tx.reservationExternalRef.create({ data: { reservationId: res.id, channelListingId: l.id, provider: "ICAL", scopeKey: l.id, externalId: ev.uid, instanceKey: ev.instanceKey } });
      await tx.reservationChange.create({ data: { reservationId: res.id, kind: "CREATED", after: { checkIn: ev.start, checkOut: ev.end, status: ev.state }, reason: "ICAL_IMPORT" } });
      stats.inserted++;
    }

    // Ausentes nesta leitura bem-sucedida → suspeitos; cancelamento só após política de tombstone.
    const r = await applyReconciliation(tx, refs.filter((x) => !seen.has(`${x.externalId}|${x.instanceKey}`)).map((x) => x.reservation), today, now);
    stats.suspect += r.suspect;
    stats.cancelled += r.cancelled;
  }, { timeout: 60_000, maxWait: 10_000 });
  return stats;
}

export async function syncListing(listingId: string, trigger: "schedule" | "manual" | "cron" = "schedule") {
  const l = await prisma.channelListing.findUnique({ where: { id: listingId }, include: { property: { select: { id: true, organizationId: true, timezone: true, syncMode: true, status: true } } } });
  if (!l || !l.active || !l.icalImportUrlEncrypted) return { status: "SKIPPED" as const, reason: "NOT_CONFIGURED" };
  if (l.property.syncMode !== "ICAL") return { status: "SKIPPED" as const, reason: "PROVIDER_NOT_ICAL" }; // nunca dois provedores escrevendo
  if (l.property.status === "ARCHIVED") return { status: "SKIPPED" as const, reason: "ARCHIVED" };
  if (!(await acquireLock(l.id))) return { status: "SKIPPED" as const, reason: "LOCKED" };

  const started = Date.now();
  const run = await prisma.syncRun.create({ data: { organizationId: l.organizationId, propertyId: l.propertyId, channelListingId: l.id, provider: "ICAL", status: "RUNNING", trigger } });
  try {
    let body: string, httpStatus: number;
    try {
      ({ body, httpStatus } = await fetchIcs(decrypt(l.icalImportUrlEncrypted), l.channel));
    } catch (e) {
      const fe = e instanceof FeedError ? e : new FeedError("NETWORK");
      await failRun(l, run.id, fe.code, fe.httpStatus, started);
      return { status: "FAILED" as const, errorCode: fe.code };
    }
    await prisma.channelListing.update({ where: { id: l.id }, data: { lastFeedFetchAt: new Date() } });

    const today = todayIn(l.property.timezone);
    let parsed;
    try {
      parsed = parseIcs(body, { propertyTz: l.property.timezone, window: { from: addDays(today, -WINDOW_PAST_DAYS), to: addDays(today, WINDOW_FUTURE_DAYS) } });
    } catch (e) {
      const code = e instanceof IcsParseError ? e.code : "NOT_ICALENDAR";
      await failRun(l, run.id, code, httpStatus, started);
      return { status: "FAILED" as const, errorCode: code };
    }

    // Feed vazio inesperado (antes havia itens futuros): preserva o snapshot e avisa.
    if (parsed.events.length === 0) {
      const futureCount = await prisma.reservationExternalRef.count({ where: { provider: "ICAL", scopeKey: l.id, reservation: { status: { not: "CANCELLED" }, checkOutDate: { gt: fromISODate(today) } } } });
      if (futureCount > 0) {
        await failRun(l, run.id, "UNEXPECTED_EMPTY", httpStatus, started);
        return { status: "FAILED" as const, errorCode: "UNEXPECTED_EMPTY" };
      }
    }

    const applied = await applyFeedEvents(l, parsed.events, today);
    await refreshPropertyState(l.propertyId);
    const echoes = await prisma.reservation.count({ where: { propertyId: l.propertyId, isEcho: true, sourceChannel: l.channel, status: { not: "CANCELLED" } } });
    const stats: SyncStats = { read: parsed.events.length, skipped: parsed.skipped, echoes, ...applied, durationMs: Date.now() - started };
    const changed = applied.inserted + applied.updated + applied.cancelled > 0;
    const now = new Date();
    await prisma.$transaction([
      prisma.syncRun.update({ where: { id: run.id }, data: { status: "SUCCESS", finishedAt: now, httpStatus, stats } }),
      prisma.channelListing.update({ where: { id: l.id }, data: { status: "HEALTHY", consecutiveFailures: 0, lastAttemptAt: now, lastSuccessfulSyncAt: now, lastErrorCode: null, lastEventCount: parsed.events.length, ...(changed ? { lastChangedAt: now } : {}) } }),
    ]);
    await resolveListingIssues(l);
    logger.info({ listingId: l.id, propertyId: l.propertyId, channel: l.channel, host: l.icalImportHost, httpStatus, ...stats }, "ical sync ok");
    return { status: "SUCCESS" as const, stats };
  } catch (e) {
    logger.error({ listingId: l.id, err: (e as Error).message }, "ical sync crashed");
    await failRun(l, run.id, "INTERNAL", undefined, started).catch(() => undefined);
    return { status: "FAILED" as const, errorCode: "INTERNAL" };
  } finally {
    await releaseLock(l.id);
  }
}

/** Marca anúncios sem sucesso há muito tempo como atrasados (DEGRADED + alerta STALE_FEED). */
export async function markStaleListings() {
  const limit = new Date(Date.now() - 3 * 60 * 60_000);
  const stale = await prisma.channelListing.findMany({
    where: { active: true, icalImportUrlEncrypted: { not: null }, status: "HEALTHY", lastSuccessfulSyncAt: { lt: limit }, property: { syncMode: "ICAL" } },
    select: { id: true, organizationId: true, propertyId: true, channel: true, lastSuccessfulSyncAt: true },
  });
  for (const l of stale) {
    await prisma.channelListing.update({ where: { id: l.id }, data: { status: "DEGRADED" } });
    await prisma.syncIssue.upsert({
      where: { propertyId_type_dedupeKey: { propertyId: l.propertyId, type: "STALE_FEED", dedupeKey: l.id } },
      create: { organizationId: l.organizationId, propertyId: l.propertyId, type: "STALE_FEED", severity: "WARNING", dedupeKey: l.id, details: { channel: l.channel, lastSuccess: l.lastSuccessfulSyncAt } },
      update: { resolvedAt: null, details: { channel: l.channel, lastSuccess: l.lastSuccessfulSyncAt } },
    });
  }
}

/** Ciclo do worker/cron: anúncios iCal ativos cuja última tentativa é mais antiga que o intervalo. Sequencial + jitter. */
export async function syncAllDue(opts: { trigger?: "schedule" | "cron"; force?: boolean } = {}) {
  const intervalMs = env.SYNC_INTERVAL_MINUTES * 60_000;
  const due = await prisma.channelListing.findMany({
    where: {
      active: true,
      icalImportUrlEncrypted: { not: null },
      property: { syncMode: "ICAL", status: { not: "ARCHIVED" } },
      ...(opts.force ? {} : { OR: [{ lastAttemptAt: null }, { lastAttemptAt: { lt: new Date(Date.now() - intervalMs + 30_000) } }] }),
    },
    select: { id: true },
    orderBy: { lastAttemptAt: { sort: "asc", nulls: "first" } },
  });
  const results: { id: string; status: string }[] = [];
  for (const d of due) {
    const r = await syncListing(d.id, opts.trigger ?? "schedule");
    results.push({ id: d.id, status: r.status });
    await new Promise((res) => setTimeout(res, 200 + Math.random() * 800)); // jitter: não martelar as OTAs
  }
  await markStaleListings();
  return { processed: results.length, results, missingReadsToCancel: MISSING_READS_TO_CANCEL };
}
