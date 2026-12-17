// Writes public/robots.txt and public/sitemap.xml from lib/site.ts before every build.
// Plain files work for both builds: the Vercel server build (Cache Components on)
// and the static export for cPanel (where route-based robots/sitemap need force-static,
// which Cache Components rejects).
import fs from "node:fs";

const site = fs.readFileSync(new URL("../lib/site.ts", import.meta.url), "utf8");
const url = site.match(/SITE_URL\s*=\s*"([^"]+)"/)?.[1];
if (!url) throw new Error("SITE_URL not found in lib/site.ts");
const today = new Date().toISOString().slice(0, 10);

fs.writeFileSync(new URL("../public/robots.txt", import.meta.url), `User-Agent: *\nAllow: /\n\nSitemap: ${url}/sitemap.xml\n`);
fs.writeFileSync(
  new URL("../public/sitemap.xml", import.meta.url),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${url}/</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>1</priority></url>\n</urlset>\n`,
);
console.log(`robots.txt and sitemap.xml written for ${url}`);
