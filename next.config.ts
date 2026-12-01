import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pin workspace tracing to THIS repo (the machine has a stray ~/package-lock.json).
  outputFileTracingRoot: __dirname,
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
      {
        source: "/manifest.webmanifest",
        headers: [
          { key: "Content-Type", value: "application/manifest+json" },
        ],
      },
    ];
  },
  images: {
    // Workers has no Next.js image optimizer unless a Cloudflare Images
    // binding is configured. The app uses plain <img>, so keep next/image
    // unoptimized to avoid a runtime route that Cloudflare can't serve.
    unoptimized: true,
    remotePatterns: [
      { protocol: "https", hostname: "img.youtube.com" },
      { protocol: "https", hostname: "i.ytimg.com" }
    ]
  }
};

export default nextConfig;
