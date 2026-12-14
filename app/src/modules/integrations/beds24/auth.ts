import "server-only";
/*
 * Fase 7 (piloto API). NÃO implementado de propósito: a especificação manda consultar a documentação oficial
 * atual (https://beds24.com/api/v2/) no momento de programar e não inventar campos nem payloads.
 * Fluxo previsto: invite code → /authentication/setup → refreshToken (cifrado com BEDS24_REFRESH_TOKEN_ENCRYPTION_KEY,
 * só no servidor) → /authentication/token conforme expiresIn. Nunca expor token no navegador.
 */
export class ApiProviderNotConfiguredError extends Error {
  constructor() { super("API_PROVIDER_NOT_CONFIGURED"); }
}

export async function getAccessToken(_organizationId: string): Promise<string> {
  throw new ApiProviderNotConfiguredError();
}
