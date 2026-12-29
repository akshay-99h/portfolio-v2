import path from "node:path";

import type { NextConfig } from "next";
import { MOVED } from "./src/lib/studios";

const DEMOS_URL = "https://demos.akxost.com";
const projectRoot = path.resolve(__dirname);

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Checking folders by time and content together can leave webpack without a
  // content hash, which crashes the build at random. Content alone is enough.
  webpack(config) {
    const byContent = { hash: true };
    config.snapshot = {
      ...config.snapshot,
      module: byContent,
      resolve: byContent,
      buildDependencies: byContent,
      resolveBuildDependencies: byContent,
    };
    return config;
  },
  async redirects() {
    return [
      { source: "/projects", destination: "/work", permanent: true },
      { source: "/about", destination: "/team", permanent: true },
      // The demos live on their own site.
      { source: "/demos", destination: DEMOS_URL, permanent: true },
      {
        source: "/demos/hackathon",
        destination: `${DEMOS_URL}/open-circuit`,
        permanent: true,
      },
      {
        source: "/demos/games/:game",
        destination: `${DEMOS_URL}/play/:game`,
        permanent: true,
      },
      {
        source: "/samples/:path*",
        destination: `${DEMOS_URL}/samples/:path*`,
        permanent: true,
      },
      {
        source: "/projects/:slug(akxost|akxost-studio)/demo",
        destination: "/world",
        permanent: true,
      },
      {
        source: "/projects/:slug/demo",
        destination: `${DEMOS_URL}/:slug`,
        permanent: true,
      },
      {
        source: "/projects/akxost-studio/:path*",
        destination: "/projects/akxost/:path*",
        permanent: true,
      },
      // Games and apps moved to our sister studios.
      ...Object.entries(MOVED).map(([slug, destination]) => ({
        source: `/projects/${slug}`,
        destination,
        permanent: false,
      })),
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
