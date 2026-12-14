/*
 * Seed de DESENVOLVIMENTO: organização de demonstração + OWNER (credenciais do .env: SEED_OWNER_EMAIL/SEED_OWNER_PASSWORD)
 * + 6 imóveis com anúncios Airbnb/Booking apontando para os calendários de demonstração (/api/dev/fixtures).
 * Idempotente: não duplica se já existir. Em produção, use o convite (npm run invite).
 */
import "dotenv/config";
import { createCipheriv, createHash, randomBytes } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { hash } from "@node-rs/argon2";
import { PrismaClient } from "../src/generated/prisma/client";

if (process.env.NODE_ENV === "production") throw new Error("seed é só para desenvolvimento");
const email = process.env.SEED_OWNER_EMAIL;
const password = process.env.SEED_OWNER_PASSWORD;
if (!email || !password) throw new Error("Defina SEED_OWNER_EMAIL e SEED_OWNER_PASSWORD no .env");

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
const key = Buffer.from(process.env.ICAL_ENCRYPTION_KEY!, "base64");
const base = (process.env.APP_BASE_URL ?? "http://localhost:3210").replace(/\/$/, "");

function encrypt(plain: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key, iv);
  const data = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return ["v1", iv.toString("base64url"), c.getAuthTag().toString("base64url"), data.toString("base64url")].join(":");
}
function feedToken() {
  const t = randomBytes(32).toString("base64url");
  return { feedTokenHash: createHash("sha256").update(t).digest("hex"), feedTokenEncrypted: encrypt(t) };
}

const PROPS = [
  { name: "Altbau Prenzlauer Berg", nickname: "Prenzlauer", address: "Berlin" },
  { name: "Loft Kreuzberg", nickname: "Kreuzberg", address: "Berlin" },
  { name: "Studio Schwabing", nickname: "Schwabing", address: "München" },
  { name: "Elbblick Apartment", nickname: "Elbblick", address: "Hamburg" },
  { name: "Seehaus Starnberg", nickname: "Starnberg", address: "Starnberg" },
  { name: "Altstadt Wohnung", nickname: "Altstadt", address: "Heidelberg" },
];

async function main() {
  let org = await prisma.organization.findFirst({ where: { name: "KOVARO Demo" } });
  if (!org) org = await prisma.organization.create({ data: { name: "KOVARO Demo", defaultLocale: "de", currency: "EUR", timezone: "Europe/Berlin" } });

  const user = await prisma.user.upsert({
    where: { email: email!.toLowerCase() },
    create: { email: email!.toLowerCase(), name: "Demo Owner", passwordHash: await hash(password!, { memoryCost: 19456, timeCost: 2, parallelism: 1 }), isPlatformAdmin: true },
    update: {},
  });
  await prisma.membership.upsert({ where: { userId_organizationId: { userId: user.id, organizationId: org.id } }, create: { userId: user.id, organizationId: org.id, role: "OWNER" }, update: { role: "OWNER" } });

  for (const [i, p] of PROPS.entries()) {
    const n = i + 1;
    let prop = await prisma.property.findFirst({ where: { organizationId: org.id, name: p.name } });
    if (!prop) prop = await prisma.property.create({ data: { ...p, organizationId: org.id, timezone: "Europe/Berlin" } });
    for (const channel of ["AIRBNB", "BOOKING"] as const) {
      const url = `${base}/api/dev/fixtures/p${n}-${channel.toLowerCase()}.ics`;
      const exists = await prisma.channelListing.findFirst({ where: { propertyId: prop.id, channel } });
      if (exists) {
        if (exists.icalImportHost !== new URL(url).host) await prisma.channelListing.update({ where: { id: exists.id }, data: { icalImportUrlEncrypted: encrypt(url), icalImportHost: new URL(url).host } });
        continue;
      }
      await prisma.channelListing.create({
        data: { organizationId: org.id, propertyId: prop.id, channel, icalImportUrlEncrypted: encrypt(url), icalImportHost: new URL(url).host, status: "DEGRADED", ...feedToken() },
      });
    }
  }
  console.log(`Seed ok: organização "${org.name}", ${PROPS.length} imóveis, login ${user.email} (senha no .env).`);
}

main().finally(() => prisma.$disconnect());
