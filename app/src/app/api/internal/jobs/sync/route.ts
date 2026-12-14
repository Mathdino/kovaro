import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { safeEqual } from "@/lib/crypto";
import { syncAllDue } from "@/modules/integrations/sync/sync";

/** Só cron/worker com segredo privado: Authorization: Bearer <CRON_SHARED_SECRET>. */
export const maxDuration = 300;

async function run(req: Request) {
  const auth = req.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token || !safeEqual(token, env.CRON_SHARED_SECRET)) return NextResponse.json({ error: { code: "UNAUTHORIZED" } }, { status: 401 });
  const r = await syncAllDue({ trigger: "cron" });
  return NextResponse.json({ data: { processed: r.processed, failed: r.results.filter((x) => x.status === "FAILED").length } });
}

export const POST = run;
// Vercel Cron chama com GET e o mesmo cabeçalho (CRON_SECRET = CRON_SHARED_SECRET).
export const GET = run;
