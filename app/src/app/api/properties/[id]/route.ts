import { handle, readJson } from "@/lib/api";
import { requireApi } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/csrf";
import { getProperty, updateProperty } from "@/modules/properties/service";
import { listingView } from "@/modules/properties/listings";

type P = { params: Promise<{ id: string }> };

export async function GET(_: Request, { params }: P) {
  return handle(async () => {
    const ctx = await requireApi("property:read");
    const { listings, ...rest } = await getProperty(ctx, (await params).id);
    return { ...rest, listings: listings.map((l) => listingView(ctx, l)) };
  });
}

export async function PATCH(req: Request, { params }: P) {
  return handle(async () => {
    assertSameOrigin(req);
    const ctx = await requireApi("property:write");
    const p = await updateProperty(ctx, (await params).id, await readJson(req));
    return { id: p.id };
  });
}
