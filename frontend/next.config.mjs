import path from "node:path";
import { fileURLToPath } from "node:url";

// Pin the tracing root to this folder: silences "multiple lockfiles" warnings if another package-lock.json exists higher up.
const root = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingRoot: root,
  reactStrictMode: true,
  poweredByHeader: false,
  // Benchmark plots are plain <img> tags served by the API, so no image optimiser is needed.
  images: { unoptimized: true },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
