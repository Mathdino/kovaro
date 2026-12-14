import { renderFeedByToken } from "@/modules/integrations/ical/feed";
import { hit } from "@/lib/auth/rate-limit";

/*
 * Feed iCal de SAÍDA (especificação 6.3). Público por token (sem sessão), protegido pela entropia do token.
 * text/calendar; ETag + Last-Modified; 304 quando nada mudou. Sem dados pessoais.
 */
export const dynamic = "force-dynamic";

async function respond(req: Request, rawToken: string, head: boolean) {
  const token = rawToken.replace(/\.ics$/i, "");
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "?";
  if (!(await hit(`feed:ip:${ip}`, 240, 60_000))) return new Response("Too Many Requests", { status: 429, headers: { "Retry-After": "60" } });
  const feed = await renderFeedByToken(token);
  if (!feed) return new Response("Not Found", { status: 404, headers: { "Cache-Control": "no-store" } });
  const headers: Record<string, string> = {
    "Content-Type": "text/calendar; charset=utf-8",
    "Content-Disposition": "inline; filename=kovaro.ics",
    "Cache-Control": "private, max-age=0, must-revalidate",
    ETag: feed.etag,
    "X-Robots-Tag": "noindex",
  };
  if (feed.lastModified.getTime() > 0) headers["Last-Modified"] = feed.lastModified.toUTCString();
  if (req.headers.get("if-none-match") === feed.etag) return new Response(null, { status: 304, headers });
  return new Response(head ? null : feed.body, { status: 200, headers });
}

export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  return respond(req, (await params).token, false);
}

export async function HEAD(req: Request, { params }: { params: Promise<{ token: string }> }) {
  return respond(req, (await params).token, true);
}
