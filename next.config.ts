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

// Safety headers for every page. The admin page is stricter and must come last, because the last match wins: never inside
// any frame, never passed on as a referrer, no scripts from elsewhere. (The static build ignores these: set them at the host.)
const policy = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
const headers: NextConfig["headers"] = async () => [
  {
    source: "/:path*",
    headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    ],
  },
  ...["/admin", "/admin/:path*"].map((source) => ({
    source,
    headers: [
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "no-referrer" },
      ...(process.env.NODE_ENV === "production" ? [{ key: "Content-Security-Policy", value: policy }] : []), // development needs more
    ],
  })),
];

// Files called *.server.ts(x) in app/ (the admin page and its routes) exist only in builds that have a server.
const pageExtensions = ["server.tsx", "server.ts", "tsx", "ts"];

const nextConfig: NextConfig =
  target === "static"
    ? { output: "export", pageExtensions: ["tsx", "ts"], trailingSlash: true, images: { unoptimized: true }, turbopack }
    : target === "standalone"
      ? { output: "standalone", headers, pageExtensions, turbopack } // no Cache Components: built without the database, so pages are made per visitor
      : { headers, pageExtensions, cacheComponents: true, partialPrefetching: true, turbopack };

export default nextConfig;
