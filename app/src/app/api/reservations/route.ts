import { handle } from "@/lib/api";
import { requireApi } from "@/lib/auth/session";
import { toISODate } from "@/lib/dates";
import { listReservations } from "@/modules/reservations/service";

export async function GET(req: Request) {
  return handle(async () => {
    const ctx = await requireApi("reservation:read");
    const q = new URL(req.url).searchParams;
    const opt = (k: string) => q.get(k) ?? undefined;
    const rows = await listReservations(ctx, { propertyId: opt("propertyId"), channel: opt("channel"), status: opt("status"), from: opt("from"), to: opt("to") });
    return rows.map((r) => ({
      id: r.id, propertyId: r.propertyId, propertyName: r.property.name, sourceChannel: r.sourceChannel, sourceProvider: r.sourceProvider,
      checkInDate: toISODate(r.checkInDate), checkOutDate: toISODate(r.checkOutDate), status: r.status, inConflict: r.inConflict,
      guestName: r.guestName, totalAmount: r.totalAmount?.toString() ?? null, currency: r.currency,
    }));
  });
}
