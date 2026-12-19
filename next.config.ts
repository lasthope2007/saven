import type { NextConfig } from "next";
import { environment } from "./lib/environment";
environment(process.env);
const config: NextConfig = {
  distDir: process.env.SAVEN_QA === "1" ? ".next-qa" : ".next",
  devIndicators: false,
  poweredByHeader: false,
  experimental: { serverActions: { bodySizeLimit: "4mb" }, cpus: 3 },
  serverExternalPackages: [
    "better-auth",
    "@better-auth/prisma-adapter",
    "sharp",
  ],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Content-Security-Policy",
            value:
              "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; img-src 'self' data: blob:",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};
export default config;
