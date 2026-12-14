import "server-only";
import type { Tx } from "@/lib/prisma";
import { toISODate } from "@/lib/dates";

/*
 * Política de tombstone (documentada também em docs/SINCRONIZACAO.md):
 *  · item que some do feed numa leitura BEM-SUCEDIDA vira "suspeito" (missingCount++, missingSince);
 *  · só é cancelado (nunca apagado) após MISSING_READS_TO_CANCEL leituras seguidas sem ele
 *    E pelo menos MISSING_MIN_MS desde a primeira ausência;
 *  · itens já encerrados (check-out no passado) não são tocados: os canais tiram o passado do feed;
 *  · erro de rede / feed inválido / feed vazio inesperado nunca chegam aqui.
 */
export const MISSING_READS_TO_CANCEL = 3;
export const MISSING_MIN_MS = 30 * 60_000;

type Missing = { id: string; checkOutDate: Date; status: string; missingCount: number; missingSince: Date | null };

export async function applyReconciliation(tx: Tx, missing: Missing[], today: string, now: Date) {
  let suspect = 0, cancelled = 0;
  for (const r of missing) {
    if (r.status === "CANCELLED") continue;
    if (toISODate(r.checkOutDate) <= today) continue;
    const count = r.missingCount + 1;
    const since = r.missingSince ?? now;
    if (count >= MISSING_READS_TO_CANCEL && now.getTime() - since.getTime() >= MISSING_MIN_MS) {
      await tx.reservation.update({ where: { id: r.id }, data: { status: "CANCELLED", cancelledAt: now, cancelReason: "REMOVED_FROM_FEED", missingCount: count, missingSince: since } });
      await tx.reservationChange.create({ data: { reservationId: r.id, kind: "CANCELLED", before: { status: r.status }, after: { status: "CANCELLED" }, reason: "REMOVED_FROM_FEED" } });
      cancelled++;
    } else {
      await tx.reservation.update({ where: { id: r.id }, data: { missingCount: count, missingSince: since } });
      suspect++;
    }
  }
  return { suspect, cancelled };
}
