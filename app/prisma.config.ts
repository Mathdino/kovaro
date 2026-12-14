import "dotenv/config";
import { defineConfig, env } from "prisma/config";

// Migrations pela conexão DIRETA (sem pooler); a aplicação usa DATABASE_URL (pooler).
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  datasource: { url: process.env.DIRECT_URL ? env("DIRECT_URL") : env("DATABASE_URL") },
});
