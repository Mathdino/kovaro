import { handle, readJson } from "@/lib/api";
import { requireApi } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/csrf";
import { createInvitation } from "@/modules/organizations/service";

/** OWNER convida; o link volta uma única vez (o banco guarda só o hash). */
export async function POST(req: Request) {
  return handle(async () => {
    assertSameOrigin(req);
    const ctx = await requireApi("team:manage");
    return createInvitation(ctx, await readJson(req));
  }, 201);
}
