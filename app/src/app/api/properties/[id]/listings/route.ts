import { handle, readJson } from "@/lib/api";
import { requireApi } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/csrf";
import { createListing, listingView } from "@/modules/properties/listings";

/** Registra canal + URL iCal de entrada (validada contra SSRF e contra o host do canal). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    assertSameOrigin(req);
    const ctx = await requireApi("listing:write");
    const l = await createListing(ctx, (await params).id, await readJson(req));
    return listingView(ctx, l);
  }, 201);
}
