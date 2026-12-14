import { handle, readJson } from "@/lib/api";
import { requireApi } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/csrf";
import { createProperty, listProperties } from "@/modules/properties/service";

export async function GET(req: Request) {
  return handle(async () => {
    const ctx = await requireApi("property:read");
    const q = new URL(req.url).searchParams;
    const rows = await listProperties(ctx, { q: q.get("q")?.slice(0, 80) ?? undefined, status: q.get("status") ?? undefined });
    return rows.map((p) => ({
      id: p.id, name: p.name, nickname: p.nickname, timezone: p.timezone, status: p.status, syncMode: p.syncMode, openIssues: p._count.issues,
      listings: p.listings.map((l) => ({ id: l.id, channel: l.channel, status: l.status, active: l.active, lastSuccessfulSyncAt: l.lastSuccessfulSyncAt })),
    }));
  });
}

export async function POST(req: Request) {
  return handle(async () => {
    assertSameOrigin(req);
    const ctx = await requireApi("property:write");
    const p = await createProperty(ctx, await readJson(req));
    return { id: p.id };
  }, 201);
}
