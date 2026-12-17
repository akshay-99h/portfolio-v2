import type { MetadataRoute } from "next";

import { getAllPosts } from "@/lib/blog/posts";
import { PROJECT_CASES } from "@/lib/data/project-cases";
import { SECURITY_WORK } from "@/lib/data/security-work";
import { absoluteUrl } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: MetadataRoute.Sitemap = [
    { path: "/", priority: 1, changeFrequency: "weekly" as const },
    { path: "/demos", priority: 0.85, changeFrequency: "weekly" as const },
    { path: "/projects", priority: 0.9, changeFrequency: "weekly" as const },
    { path: "/security", priority: 0.85, changeFrequency: "monthly" as const },
    {
      path: "/security/contact",
      priority: 0.7,
      changeFrequency: "yearly" as const,
    },
    {
      path: "/demos/hackathon",
      priority: 0.7,
      changeFrequency: "monthly" as const,
    },
    { path: "/tech", priority: 0.8, changeFrequency: "monthly" as const },
    { path: "/about", priority: 0.8, changeFrequency: "monthly" as const },
    { path: "/blog", priority: 0.7, changeFrequency: "weekly" as const },
    { path: "/contact", priority: 0.7, changeFrequency: "yearly" as const },
    { path: "/world", priority: 0.5, changeFrequency: "yearly" as const },
    { path: "/playground", priority: 0.4, changeFrequency: "yearly" as const },
    ...PROJECT_CASES.map(({ slug }) => ({
      path: `/projects/${slug}`,
      priority: 0.8,
      changeFrequency: "monthly" as const,
    })),
    ...SECURITY_WORK.map(({ slug }) => ({
      path: `/security/${slug}`,
      priority: 0.75,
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
