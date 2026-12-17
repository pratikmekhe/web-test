import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: "https://ember-coffee.example", lastModified: "2026-12-17", changeFrequency: "monthly", priority: 1 }];
}
