import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().min(1),
  APP_BASE_URL: z.string().url().default("http://localhost:3210"),
  CRON_SHARED_SECRET: z.string().min(24),
  ICAL_ENCRYPTION_KEY: z.string().min(40),
  BEDS24_REFRESH_TOKEN_ENCRYPTION_KEY: z.string().optional(),
  LOG_LEVEL: z.string().default("info"),
  ICAL_DEV_ALLOW_LOCAL: z.string().optional(),
  SYNC_INTERVAL_MINUTES: z.coerce.number().int().min(5).max(240).default(15),
  BEDS24_WEBHOOK_ENABLED: z.string().optional(),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  // Mensagem sem valores (não vaza segredo em log).
  throw new Error("Variáveis de ambiente inválidas: " + parsed.error.issues.map((i) => i.path.join(".")).join(", "));
}

export const env = parsed.data;
export const isProduction = env.NODE_ENV === "production";
/** Feeds http://localhost só em dev e com flag explícita. */
export const allowLocalFeeds = !isProduction && env.ICAL_DEV_ALLOW_LOCAL === "true";
