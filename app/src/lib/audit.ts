import "server-only";
import { prisma, type Prisma } from "./prisma";

export async function audit(input: { organizationId?: string | null; actorUserId?: string | null; action: string; entity?: string; entityId?: string; details?: Prisma.InputJsonValue; ipAddress?: string | null }) {
  await prisma.auditLog.create({ data: { ...input, organizationId: input.organizationId ?? null } }).catch(() => undefined);
}
