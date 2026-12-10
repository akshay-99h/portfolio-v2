import { ArrowUpRight } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { BlogPost } from "@/types/blog";

function BlogCard({ post, heading = 3 }: { post: BlogPost; heading?: 2 | 3 }) {
  const Heading = heading === 2 ? "h2" : "h3";
  return (
    <article className="flex h-full flex-col justify-between py-6">
      <div className="space-y-4">
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span>{post.date}</span>
          <span className="h-1 w-1 rounded-full bg-muted-foreground/40" />
          <span>{post.readTime} min read</span>
        </div>

        <div>
          <Heading className="flex items-start justify-between gap-3 text-xl font-bold tracking-tight sm:text-2xl">
            {post.title}
            <ArrowUpRight
              className="mt-0.5 size-5 shrink-0 text-signal"
              aria-hidden="true"
            />
          </Heading>
          <p className="mt-2 text-sm leading-7 text-muted-foreground">
            {post.excerpt}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {post.tags.map((tag) => (
            <Badge
              key={tag}
              variant="outline"
              className="px-2.5 py-1 text-[11px]"
            >
              {tag}
            </Badge>
          ))}
        </div>
      </div>
    </article>
  );
}

export { BlogCard };
