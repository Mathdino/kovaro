import { handle } from "@/lib/api";
import { requireApi } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/csrf";
import { deleteBlock } from "@/modules/availability/service";

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    assertSameOrigin(req);
    const ctx = await requireApi("block:write");
    await deleteBlock(ctx, (await params).id);
    return { ok: true };
  });
}
