/*
 * Contratos internos (especificação 5.2). O domínio (reservas, bloqueios, agenda) não conhece iCal nem API:
 * cada imóvel tem um provedor ativo (Property.syncMode) e o SyncService escolhe o adaptador.
 */
export type Channel = "AIRBNB" | "BOOKING";
export type Provider = "ICAL" | "BEDS24";
export type ReservationState = "ACTIVE" | "CANCELLED" | "UNKNOWN_BLOCK";

export type NormalizedReservation = {
  externalId: string;
  /** Instância de recorrência (YYYY-MM-DD) ou "" quando o evento não se repete. */
  instanceKey: string;
  propertyId: string;
  sourceChannel: Channel | "MANUAL" | "UNKNOWN";
  checkInDate: string; // YYYY-MM-DD
  checkOutDate: string; // YYYY-MM-DD, exclusiva
  state: ReservationState;
  guestName?: string | null;
  totalAmount?: string | null; // decimal em string, nunca float
  /** Indício de que o evento é eco de algo publicado pelo próprio KOVARO. */
  echoHint?: boolean;
};

export interface ReservationReader {
  listReservations(propertyId: string): Promise<NormalizedReservation[]>;
}

export interface AvailabilityWriter {
  updateAvailability(input: { propertyId: string; fromDate: string; toDate: string; available: boolean }): Promise<void>;
}

/** Publicação de feed é capacidade separada: o iCal não "escreve" nos canais, só expõe um calendário. */
export interface CalendarFeedPublisher {
  renderFeed(input: { listingId: string }): Promise<{ body: string; etag: string; lastModified: Date }>;
}
