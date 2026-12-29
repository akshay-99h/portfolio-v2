import path from "node:path";

import type { NextConfig } from "next";

const projectRoot = path.resolve(__dirname);

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async redirects() {
    return [
      { source: "/projects", destination: "/work", permanent: true },
      { source: "/about", destination: "/team", permanent: true },
      {
        source: "/projects/akxost-studio/:path*",
        destination: "/projects/akxost/:path*",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
  // The Babel-based compiler pass is heavy in dev (it transpiles three/drei/
  // gsap on every boot) and was pinning the machine. Keep it for prod builds.
  reactCompiler: process.env.NODE_ENV === "production",
  outputFileTracingRoot: projectRoot,
  turbopack: {
    root: projectRoot,
  },
};

export default nextConfig;
