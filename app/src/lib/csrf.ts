import "server-only";
import { env } from "./env";
import { ForbiddenError } from "./errors";

/** Mutação via API com cookie de sessão: exige Origin do próprio app (defesa extra além do SameSite=Lax). */
export function assertSameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return; // clientes não-navegador não mandam Origin; a sessão continua obrigatória
  const allowed = new Set([new URL(env.APP_BASE_URL).origin, new URL(req.url).origin]);
  if (!allowed.has(origin)) throw new ForbiddenError();
}
