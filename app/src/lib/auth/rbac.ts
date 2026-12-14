import type { Role } from "@/generated/prisma/enums";

/** RBAC no servidor. Esconder botão na UI é só conveniência; a checagem vale aqui. */
const MATRIX = {
  "property:read": ["OWNER", "MANAGER", "VIEWER"],
  "property:write": ["OWNER", "MANAGER"],
  "listing:write": ["OWNER", "MANAGER"],
  "listing:secrets": ["OWNER", "MANAGER"],
  "reservation:read": ["OWNER", "MANAGER", "VIEWER"],
  "reservation:write": ["OWNER", "MANAGER"],
  "block:write": ["OWNER", "MANAGER"],
  "sync:run": ["OWNER", "MANAGER"],
  "finance:read": ["OWNER", "MANAGER"],
  "finance:write": ["OWNER", "MANAGER"],
  "team:manage": ["OWNER"],
  "org:settings": ["OWNER"],
  "integration:manage": ["OWNER"],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof MATRIX;
export const can = (role: Role, p: Permission) => (MATRIX[p] as readonly Role[]).includes(role);
