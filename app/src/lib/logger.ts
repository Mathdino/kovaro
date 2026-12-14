import "server-only";
import pino from "pino";
import { env } from "./env";

/** Logs estruturados. Nunca registrar URL iCal completa, token, senha ou dados de hóspede. */
export const logger = pino({
  level: env.LOG_LEVEL,
  base: { app: "kovaro" },
  redact: { paths: ["*.password", "*.token", "*.url", "*.icalUrl", "*.guestName", "*.email"], censor: "[redacted]" },
});
