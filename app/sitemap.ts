import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: "https://bounzo.vercel.app/customer",
      lastModified: "2026-12-13",
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: "https://bounzo.vercel.app/lockers",
      lastModified: "2026-12-13",
      changeFrequency: "weekly",
      priority: 0.9,
    },
  ];
}
