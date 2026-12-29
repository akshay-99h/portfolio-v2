import type { MetadataRoute } from "next";

import { getAllPosts } from "@/lib/blog/posts";
import { PROJECT_CASES } from "@/lib/data/project-cases";
import { absoluteUrl } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: MetadataRoute.Sitemap = [
    { path: "/", priority: 1, changeFrequency: "weekly" as const },
    { path: "/demos", priority: 0.85, changeFrequency: "weekly" as const },
    { path: "/solutions", priority: 0.9, changeFrequency: "monthly" as const },
    { path: "/work", priority: 0.9, changeFrequency: "weekly" as const },
    {
      path: "/demos/hackathon",
      priority: 0.7,
      changeFrequency: "monthly" as const,
    },
    { path: "/tech", priority: 0.8, changeFrequency: "monthly" as const },
    { path: "/team", priority: 0.8, changeFrequency: "monthly" as const },
    { path: "/blog", priority: 0.7, changeFrequency: "weekly" as const },
    { path: "/contact", priority: 0.7, changeFrequency: "yearly" as const },
    { path: "/world", priority: 0.5, changeFrequency: "yearly" as const },
    { path: "/playground", priority: 0.4, changeFrequency: "yearly" as const },
    ...PROJECT_CASES.map(({ slug }) => ({
      path: `/projects/${slug}`,
      priority: 0.8,
      changeFrequency: "monthly" as const,
    })),
  ].map(({ path, ...rest }) => ({
    url: absoluteUrl(path),
    ...rest,
  }));

  const posts: MetadataRoute.Sitemap = getAllPosts().map((post) => ({
    url: absoluteUrl(`/blog/${post.slug}`),
    lastModified: new Date(post.date),
    changeFrequency: "yearly",
    priority: 0.6,
  }));

  return [...pages, ...posts];
}
