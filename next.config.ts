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

const nextConfig: NextConfig =
  target === "static"
    ? { output: "export", trailingSlash: true, images: { unoptimized: true }, turbopack }
    : target === "standalone"
      ? { output: "standalone", cacheComponents: true, partialPrefetching: true, turbopack }
      : { cacheComponents: true, partialPrefetching: true, turbopack };

export default nextConfig;
