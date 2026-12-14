import { createHash } from "node:crypto";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";

/*
 * Webhook do provedor por API (fase 7). Desligado até a contratação (BEDS24_WEBHOOK_ENABLED=true).
 * Ligado: registra rápido (idempotente pelo hash do payload) e responde 202; processamento fora da requisição,
 * sempre seguido de reconciliação por GET /bookings. Não assume cabeçalho de assinatura não documentado.
 */
export async function POST(req: Request) {
  if (env.BEDS24_WEBHOOK_ENABLED !== "true") return new Response("Not Found", { status: 404 });
  const body = await req.text();
  if (body.length > 256 * 1024) return new Response("Payload Too Large", { status: 413 });
  const payloadHash = createHash("sha256").update(body).digest("hex");
  let externalEventId: string | null = null;
  try {
    const j = JSON.parse(body) as { id?: unknown };
    externalEventId = j.id != null ? String(j.id).slice(0, 100) : null;
  } catch {
    /* corpo não-JSON: guarda só o hash */
  }
  await prisma.webhookEvent.upsert({
    where: { provider_payloadHash: { provider: "BEDS24", payloadHash } },
    create: { provider: "BEDS24", payloadHash, externalEventId },
    update: {},
  });
  logger.info({ payloadHash: payloadHash.slice(0, 12) }, "webhook received");
  return new Response(null, { status: 202 });
}
