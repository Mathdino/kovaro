/*
 * Administrador técnico cria a organização do cliente (se não existir) e gera o convite do primeiro OWNER.
 *   npm run invite -- --org "Nome do cliente" --email dono@exemplo.de [--role OWNER] [--locale de]
 * Imprime o link UMA vez (o banco guarda só o hash). Validade: 7 dias, uso único.
 */
import "dotenv/config";
import { createHash, randomBytes } from "node:crypto";
import { parseArgs } from "node:util";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const { values } = parseArgs({ options: { org: { type: "string" }, email: { type: "string" }, role: { type: "string", default: "OWNER" }, locale: { type: "string", default: "de" } } });
if (!values.org || !values.email) {
  console.error('Uso: npm run invite -- --org "Nome" --email pessoa@exemplo.de [--role OWNER|MANAGER|VIEWER] [--locale de|en|pt]');
  process.exit(1);
}
const role = values.role as "OWNER" | "MANAGER" | "VIEWER";
if (!["OWNER", "MANAGER", "VIEWER"].includes(role)) throw new Error("role inválido");
const locale = values.locale as "de" | "en" | "pt";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

async function main() {
  let org = await prisma.organization.findFirst({ where: { name: values.org } });
  if (!org) org = await prisma.organization.create({ data: { name: values.org!, defaultLocale: locale } });
  const token = randomBytes(32).toString("base64url");
  const email = values.email!.trim().toLowerCase();
  await prisma.invitation.updateMany({ where: { organizationId: org.id, email, acceptedAt: null, revokedAt: null }, data: { revokedAt: new Date() } });
  await prisma.invitation.create({ data: { organizationId: org.id, email, role, tokenHash: createHash("sha256").update(token).digest("hex"), expiresAt: new Date(Date.now() + 7 * 24 * 3_600_000) } });
  await prisma.auditLog.create({ data: { organizationId: org.id, action: "invitation.create.cli", details: { role } } });
  const base = (process.env.APP_BASE_URL ?? "http://localhost:3210").replace(/\/$/, "");
  console.log(`Organização: ${org.name}\nConvite (${role}) para ${email}, válido por 7 dias:\n${base}/convite/${token}`);
}

main().finally(() => prisma.$disconnect());
