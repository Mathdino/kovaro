/*
 * Worker de sincronização (processo separado da web): a cada SYNC_INTERVAL_MINUTES chama o job interno,
 * que processa os anúncios em sequência com jitter e lock por anúncio. Não roda duas rodadas ao mesmo tempo.
 *   npm run worker
 * Alternativa sem processo próprio: cron externo/Vercel Cron → POST /api/internal/jobs/sync com Bearer CRON_SHARED_SECRET.
 */
import "dotenv/config";

const base = (process.env.APP_BASE_URL ?? "http://localhost:3210").replace(/\/$/, "");
const secret = process.env.CRON_SHARED_SECRET;
const minutes = Math.max(5, Number(process.env.SYNC_INTERVAL_MINUTES ?? 15));
if (!secret) throw new Error("CRON_SHARED_SECRET ausente");

let running = false;

async function tick() {
  if (running) return;
  running = true;
  const started = Date.now();
  try {
    const res = await fetch(`${base}/api/internal/jobs/sync`, { method: "POST", headers: { Authorization: `Bearer ${secret}` }, signal: AbortSignal.timeout(10 * 60_000) });
    const body = await res.json().catch(() => ({}));
    console.log(JSON.stringify({ at: new Date().toISOString(), status: res.status, ...body, ms: Date.now() - started }));
  } catch (e) {
    console.error(JSON.stringify({ at: new Date().toISOString(), error: (e as Error).message }));
  } finally {
    running = false;
  }
}

console.log(`KOVARO sync worker: a cada ${minutes} min → ${base}`);
void tick();
setInterval(() => {
  // jitter de até 60 s para não bater sempre no mesmo segundo
  setTimeout(() => void tick(), Math.random() * 60_000);
}, minutes * 60_000);
