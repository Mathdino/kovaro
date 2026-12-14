import { isProduction } from "@/lib/env";
import { fixtureIcs } from "@/modules/integrations/ical/dev-fixtures";

/** SÓ EM DESENVOLVIMENTO: .ics de demonstração (datas relativas a hoje) para testar o sync de ponta a ponta. */
export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  if (isProduction) return new Response("Not Found", { status: 404 });
  const body = fixtureIcs((await params).name.replace(/\.ics$/, ""));
  if (body === null) return new Response("Not Found", { status: 404 });
  return new Response(body, { headers: { "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "no-store" } });
}
