import "server-only";
import { prisma } from "../prisma";
import { RateLimitError } from "../errors";

/** Janela fixa persistida no banco (vale entre instâncias). Retorna false quando estourou. */
export async function hit(key: string, limit: number, windowMs: number): Promise<boolean> {
  const now = new Date();
  const row = await prisma.rateLimit.findUnique({ where: { key } });
  if (!row || now.getTime() - row.windowStart.getTime() > windowMs) {
    await prisma.rateLimit.upsert({ where: { key }, create: { key, count: 1, windowStart: now }, update: { count: 1, windowStart: now } });
    return true;
  }
  if (row.count >= limit) return false;
  await prisma.rateLimit.update({ where: { key }, data: { count: { increment: 1 } } });
  return true;
}

export async function enforce(key: string, limit: number, windowMs: number) {
  if (!(await hit(key, limit, windowMs))) throw new RateLimitError();
}

export const clearLimit = (key: string) => prisma.rateLimit.deleteMany({ where: { key } });
