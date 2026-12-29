import type { NextConfig } from "next";

function getBackendUrl() {
  const hosted = process.env.VERCEL === "1" && process.env.VERCEL_ENV !== "development";
  const configured =
    process.env.BACKEND_URL?.trim() ||
    process.env.NEXT_PUBLIC_BACKEND_URL?.trim() ||
    (hosted ? "" : "http://localhost:5000");

  if (!configured) return null;
  const url = new URL(configured);
  if (hosted && (url.protocol !== "https:" || /^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(url.hostname))) {
    return null;
  }
  // A copied API base may already include /api. Both rewrites need the service root.
  return configured.replace(/\/+$/, "").replace(/\/api$/, "");
}

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  async rewrites() {
    const backend = getBackendUrl();
    if (!backend) {
      console.warn("Set BACKEND_URL to the public HTTPS URL of the Placement Hub API and redeploy.");
    }
    return ["/api/:path*", "/uploads/:path*"].map((source) => ({
      source,
      destination: backend ? `${backend}${source}` : "/backend-unavailable",
    }));
  },
};

export default nextConfig;
