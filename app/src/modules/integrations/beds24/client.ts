import "server-only";
import { getAccessToken } from "./auth";

/*
 * Cliente HTTP da API V2 (fase 7). Requisitos já definidos: timeout, retry com backoff, limite de requisições,
 * correlação de logs, idempotência e paginação. Endpoints a confirmar na Swagger oficial:
 * GET /properties · GET /bookings · GET/POST /inventory/rooms/calendar.
 */
export async function apiGet(organizationId: string, _path: string, _query?: Record<string, string>): Promise<unknown> {
  await getAccessToken(organizationId); // lança ApiProviderNotConfiguredError até a contratação
  throw new Error("unreachable");
}
