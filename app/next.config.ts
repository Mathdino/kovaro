import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // O app fica dentro da pasta do site institucional (kovaro/app): fixa a raiz para não usar o lockfile do site.
  turbopack: { root: path.resolve(import.meta.dirname) },
  outputFileTracingRoot: path.resolve(import.meta.dirname),
  poweredByHeader: false,
  serverExternalPackages: ["@node-rs/argon2", "pino"],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
