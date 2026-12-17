import type { NextConfig } from "next";

// BUILD_TARGET=static → plain HTML/CSS/JS in out/ for cPanel or any file host (cinematic-web deploy-cpanel).
// Cache Components and Partial Prefetching are not supported with static export, so they stay in the server build only.
const isStatic = process.env.BUILD_TARGET === "static";

const turbopack: NextConfig["turbopack"] = {
  rules: {
    "*.css": {
      loaders: ["@tailwindcss/turbopack"],
      as: "*.css",
    },
  },
};

const nextConfig: NextConfig = isStatic
  ? { output: "export", trailingSlash: true, images: { unoptimized: true }, turbopack }
  : { cacheComponents: true, partialPrefetching: true, turbopack };

export default nextConfig;
