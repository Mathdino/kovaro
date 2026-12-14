import "server-only";
import type { AvailabilityWriter, NormalizedReservation, ReservationReader } from "../contracts/channel-adapter";
import { ApiProviderNotConfiguredError } from "./auth";

/**
 * Adaptador do provedor por API. Implementa leitura E escrita de inventário (o iCal só lê + publica feed).
 * Ativado por imóvel (Property.syncMode = BEDS24) — nunca junto com o iCal escrevendo a mesma disponibilidade.
 */
export class ApiProviderAdapter implements ReservationReader, AvailabilityWriter {
  constructor(private organizationId: string) {}
  async listReservations(_propertyId: string): Promise<NormalizedReservation[]> {
    throw new ApiProviderNotConfiguredError();
  }
  async updateAvailability(_input: { propertyId: string; fromDate: string; toDate: string; available: boolean }): Promise<void> {
    throw new ApiProviderNotConfiguredError();
  }
}
