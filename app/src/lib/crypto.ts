import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { env } from "./env";

/*
 * AES-256-GCM para segredos em repouso (URL iCal de entrada, token do feed para reexibição).
 * Formato "v1:<iv>:<tag>:<dados>" — o prefixo permite rotacionar a chave depois.
 */
const KEYS: Record<string, Buffer> = { v1: Buffer.from(env.ICAL_ENCRYPTION_KEY, "base64") };
const CURRENT = "v1";
if (KEYS.v1.length !== 32) throw new Error("ICAL_ENCRYPTION_KEY precisa ter 32 bytes (base64)");

export function encrypt(plain: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", KEYS[CURRENT], iv);
  const data = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return [CURRENT, iv.toString("base64url"), c.getAuthTag().toString("base64url"), data.toString("base64url")].join(":");
}

export function decrypt(payload: string): string {
  const [ver, iv, tag, data] = payload.split(":");
  const key = KEYS[ver];
  if (!key || !iv || !tag || !data) throw new Error("ciphertext inválido");
  const d = createDecipheriv("aes-256-gcm", key, Buffer.from(iv, "base64url"));
  d.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([d.update(Buffer.from(data, "base64url")), d.final()]).toString("utf8");
}

export const sha256Hex = (s: string) => createHash("sha256").update(s).digest("hex");
export const randomToken = (bytes = 32) => randomBytes(bytes).toString("base64url");
export function safeEqual(a: string, b: string) {
  const ba = Buffer.from(a), bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

/** Mostra só host + final do caminho: "www.airbnb.com/…/a1b2.ics". Nunca a URL completa. */
export function maskUrl(url: string): string {
  try {
    const u = new URL(url);
    const tail = u.pathname.split("/").filter(Boolean).pop() ?? "";
    return `${u.host}/…/${tail.length > 6 ? "…" + tail.slice(-6) : tail}`;
  } catch {
    return "…";
  }
}
