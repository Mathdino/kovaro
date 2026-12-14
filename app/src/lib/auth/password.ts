import "server-only";
import { hash, verify } from "@node-rs/argon2";

// Argon2id (parâmetros OWASP): memória 19 MiB, 2 iterações.
const OPTS = { memoryCost: 19456, timeCost: 2, parallelism: 1 } as const;
export const MIN_PASSWORD = 10;

export const hashPassword = (plain: string) => hash(plain, OPTS);
export async function verifyPassword(hashStr: string | null | undefined, plain: string) {
  if (!hashStr) {
    // Gasta o mesmo tempo para não revelar se o e-mail existe.
    await hash(plain, OPTS);
    return false;
  }
  try { return await verify(hashStr, plain); } catch { return false; }
}
