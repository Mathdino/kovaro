import "server-only";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError } from "./errors";
import { logger } from "./logger";

/**
 * Padrão de erro da API (especificação 8): código estável, requestId, validação Zod e HTTP adequado.
 * Nunca devolve stack, segredo, URL iCal completa ou dado de outra organização.
 */
export async function handle(fn: () => Promise<unknown>, status = 200): Promise<NextResponse> {
  const requestId = randomUUID();
  try {
    const data = await fn();
    return NextResponse.json({ data, requestId }, { status, headers: { "Cache-Control": "no-store", "X-Request-Id": requestId } });
  } catch (e) {
    if (e instanceof ZodError) {
      return NextResponse.json({ error: { code: "VALIDATION", issues: e.issues.map((i) => ({ path: i.path.join("."), message: i.message })) }, requestId }, { status: 422, headers: { "X-Request-Id": requestId } });
    }
    if (e instanceof AppError) {
      return NextResponse.json({ error: { code: e.code }, requestId }, { status: e.status, headers: { "X-Request-Id": requestId } });
    }
    logger.error({ requestId, err: (e as Error).message }, "api error");
    return NextResponse.json({ error: { code: "INTERNAL" }, requestId }, { status: 500, headers: { "X-Request-Id": requestId } });
  }
}

export async function readJson(req: Request, maxBytes = 64 * 1024): Promise<unknown> {
  const text = await req.text();
  if (text.length > maxBytes) throw new AppError("PAYLOAD_TOO_LARGE", 413);
  if (!text) return {};
  try { return JSON.parse(text); } catch { throw new AppError("INVALID_JSON", 400); }
}
