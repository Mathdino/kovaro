import { handle, readJson } from "@/lib/api";
import { requireApi } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/csrf";
import { createBlock } from "@/modules/availability/service";

export async function POST(req: Request) {
  return handle(async () => {
    assertSameOrigin(req);
    const ctx = await requireApi("block:write");
    const b = await createBlock(ctx, await readJson(req));
    return { id: b.id };
  }, 201);
}
