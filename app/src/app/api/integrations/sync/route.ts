import { z } from "zod";
import { handle, readJson } from "@/lib/api";
import { requireApi } from "@/lib/auth/session";
import { enforce } from "@/lib/auth/rate-limit";
import { assertSameOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { ownedListing } from "@/modules/properties/listings";
import { syncListing } from "@/modules/integrations/sync/sync";

const body = z.object({ listingId: z.string().uuid().optional() });

/** Reprocessa a sincronização (um anúncio ou todos da organização). OWNER/MANAGER + rate limit. */
export async function POST(req: Request) {
  return handle(async () => {
    assertSameOrigin(req);
    const ctx = await requireApi("sync:run");
    const { listingId } = body.parse(await readJson(req));
    if (listingId) {
      const l = await ownedListing(ctx, listingId);
      await enforce(`sync:listing:${l.id}`, 4, 60_000);
      return [{ id: l.id, ...(await syncListing(l.id, "manual")) }];
    }
    await enforce(`sync:org:${ctx.organizationId}`, 2, 60_000);
    const ids = await prisma.channelListing.findMany({
      where: { organizationId: ctx.organizationId, active: true, icalImportUrlEncrypted: { not: null }, property: { syncMode: "ICAL", status: { not: "ARCHIVED" } } },
      select: { id: true },
    });
    const out = [];
    for (const { id } of ids) out.push({ id, ...(await syncListing(id, "manual")) });
    return out;
  });
}
