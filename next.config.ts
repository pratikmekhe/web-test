import type { NextConfig } from "next";

// One codebase, three builds (cinematic-web deploy skills):
//   BUILD_TARGET=static      → plain files in out/ for cPanel or any file host (Cache Components not supported there)
//   BUILD_TARGET=standalone  → .next/standalone server for Docker / Cloud Run / any Node host
//   (unset)                  → Vercel
const target = process.env.BUILD_TARGET;

const turbopack: NextConfig["turbopack"] = {
  rules: {
    "*.css": {
      loaders: ["@tailwindcss/turbopack"],
      as: "*.css",
    },
  },
};

// The admin page: never inside another site's frame, never passed on as a referrer.
const headers: NextConfig["headers"] = async () => [
  { source: "/admin", headers: [{ key: "X-Frame-Options", value: "DENY" }, { key: "Referrer-Policy", value: "no-referrer" }] },
];

// Files called *.server.ts(x) in app/ (the admin page and its routes) exist only in builds that have a server.
const pageExtensions = ["server.tsx", "server.ts", "tsx", "ts"];

const nextConfig: NextConfig =
  target === "static"
    ? { output: "export", pageExtensions: ["tsx", "ts"], trailingSlash: true, images: { unoptimized: true }, turbopack }
    : target === "standalone"
      ? { output: "standalone", headers, pageExtensions, cacheComponents: true, partialPrefetching: true, turbopack }
      : { headers, pageExtensions, cacheComponents: true, partialPrefetching: true, turbopack };

export default nextConfig;
