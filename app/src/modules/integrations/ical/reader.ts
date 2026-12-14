import "server-only";
import { lookup as dnsLookup, type LookupAddress } from "node:dns";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import { allowLocalFeeds } from "@/lib/env";
import type { Channel } from "../contracts/channel-adapter";

/*
 * Download de .ics com proteção contra SSRF (especificação 9):
 *  · só https (http apenas para localhost em dev com ICAL_DEV_ALLOW_LOCAL)
 *  · hosts permitidos por canal
 *  · IP validado NA CONEXÃO (lookup próprio) → evita DNS rebinding entre checagem e conexão
 *  · redirect manual (máx. 3), revalidado a cada salto
 *  · timeout e tamanho máximo
 */
export const MAX_BYTES = 5 * 1024 * 1024;
export const TIMEOUT_MS = 15_000;
const MAX_REDIRECTS = 3;

const HOSTS: Record<Channel, RegExp> = {
  AIRBNB: /(^|\.)airbnb\.[a-z]{2,3}(\.[a-z]{2})?$/i,
  BOOKING: /(^|\.)booking\.com$/i,
};

export class FeedError extends Error {
  constructor(public code: "INVALID_URL" | "HOST_NOT_ALLOWED" | "PRIVATE_ADDRESS" | "TIMEOUT" | "TOO_LARGE" | "HTTP_ERROR" | "TOO_MANY_REDIRECTS" | "NETWORK" | "NOT_ICALENDAR", public httpStatus?: number) {
    super(code);
  }
}

export function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 198 && (b === 18 || b === 19)) || a >= 224;
  }
  const v = ip.toLowerCase();
  if (v.startsWith("::ffff:")) return isPrivateIp(v.slice(7));
  return v === "::" || v === "::1" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80") || v.startsWith("ff");
}

const isLocalHost = (h: string) => h === "localhost" || h === "127.0.0.1" || h === "[::1]";

/** Valida a URL de entrada de um canal (antes de salvar e antes de cada download). */
export function validateFeedUrl(raw: string, channel: Channel): URL {
  let u: URL;
  try { u = new URL(raw.trim()); } catch { throw new FeedError("INVALID_URL"); }
  if (u.username || u.password) throw new FeedError("INVALID_URL");
  if (allowLocalFeeds && isLocalHost(u.hostname)) return u;
  if (u.protocol !== "https:") throw new FeedError("INVALID_URL");
  if (net.isIP(u.hostname.replace(/^\[|\]$/g, ""))) throw new FeedError("HOST_NOT_ALLOWED");
  if (!HOSTS[channel].test(u.hostname)) throw new FeedError("HOST_NOT_ALLOWED");
  return u;
}

function safeLookup(local: boolean) {
  return (hostname: string, options: object, cb: (err: NodeJS.ErrnoException | null, address: string | LookupAddress[], family?: number) => void) => {
    dnsLookup(hostname, { ...options, all: true }, (err, addresses) => {
      if (err) return cb(err, "");
      const list = addresses as LookupAddress[];
      if (!local && list.some((a) => isPrivateIp(a.address))) return cb(Object.assign(new Error("PRIVATE_ADDRESS"), { code: "PRIVATE_ADDRESS" }), "");
      if ((options as { all?: boolean }).all) return cb(null, list);
      cb(null, list[0].address, list[0].family);
    });
  };
}

function getOnce(u: URL, local: boolean, signal: AbortSignal): Promise<{ status: number; location?: string; body?: string; lastModified?: string }> {
  return new Promise((resolve, reject) => {
    const mod = u.protocol === "https:" ? https : http;
    const req = mod.request(u, {
      method: "GET",
      lookup: safeLookup(local) as never,
      headers: { "User-Agent": "KOVARO-Calendar-Sync/1.0", Accept: "text/calendar, text/plain;q=0.8, */*;q=0.1" },
      signal,
    }, (res) => {
      const status = res.statusCode ?? 0;
      if (status >= 300 && status < 400) {
        res.resume();
        return resolve({ status, location: res.headers.location });
      }
      if (status < 200 || status >= 300) {
        res.resume();
        return reject(new FeedError("HTTP_ERROR", status));
      }
      const len = Number(res.headers["content-length"] ?? 0);
      if (len > MAX_BYTES) { res.destroy(); return reject(new FeedError("TOO_LARGE", status)); }
      const chunks: Buffer[] = [];
      let size = 0;
      res.on("data", (c: Buffer) => {
        size += c.length;
        if (size > MAX_BYTES) { res.destroy(); reject(new FeedError("TOO_LARGE", status)); return; }
        chunks.push(c);
      });
      res.on("end", () => resolve({ status, body: Buffer.concat(chunks).toString("utf8"), lastModified: res.headers["last-modified"] }));
      res.on("error", () => reject(new FeedError("NETWORK", status)));
    });
    req.on("error", (e: NodeJS.ErrnoException) => {
      if (signal.aborted) return reject(new FeedError("TIMEOUT"));
      reject(new FeedError(e.code === "PRIVATE_ADDRESS" || e.message === "PRIVATE_ADDRESS" ? "PRIVATE_ADDRESS" : "NETWORK"));
    });
    req.end();
  });
}

export async function fetchIcs(rawUrl: string, channel: Channel): Promise<{ body: string; httpStatus: number; lastModified?: string }> {
  let u = validateFeedUrl(rawUrl, channel);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const local = allowLocalFeeds && isLocalHost(u.hostname);
      const r = await getOnce(u, local, ctrl.signal);
      if (r.location) {
        u = validateFeedUrl(new URL(r.location, u).toString(), channel);
        continue;
      }
      return { body: r.body ?? "", httpStatus: r.status, lastModified: r.lastModified };
    }
    throw new FeedError("TOO_MANY_REDIRECTS");
  } catch (e) {
    if (e instanceof FeedError) throw e;
    if (ctrl.signal.aborted) throw new FeedError("TIMEOUT");
    throw new FeedError("NETWORK");
  } finally {
    clearTimeout(timer);
  }
}
