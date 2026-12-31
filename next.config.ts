import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  serverExternalPackages: [
    "pg",
    "bcryptjs",
    "express",
    "helmet",
    "cors",
    "jsonwebtoken",
    "@vercel/functions",
  ],
  outputFileTracingIncludes: {
    "/api/**": ["./server/src/db/schema.sql"],
  },
};

export default nextConfig;
