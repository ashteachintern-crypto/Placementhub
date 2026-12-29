import type { NextConfig } from "next";

function getBackendUrl() {
  const hosted = process.env.VERCEL === "1" && process.env.VERCEL_ENV !== "development";
  // Only the existing production site should send requests to this Render service.
  const productionDefault =
    process.env.VERCEL_ENV === "production" &&
    process.env.VERCEL_PROJECT_PRODUCTION_URL === "placementhub-peach.vercel.app"
      ? "https://placementhub-api-95rv.onrender.com"
      : null;
  const configured =
    process.env.BACKEND_URL?.trim() ||
    process.env.NEXT_PUBLIC_BACKEND_URL?.trim() ||
    (hosted ? "" : "http://localhost:5000");

  if (!configured) return productionDefault;
  const url = new URL(configured);
  const loopback = /^(?:localhost|127\.[\d.]+|0\.0\.0\.0|\[::1\])$/.test(url.hostname);
  if (hosted && (loopback || url.protocol !== "https:")) return productionDefault;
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
