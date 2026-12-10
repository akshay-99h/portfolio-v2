import type { Metadata } from "next";
import Link from "next/link";

import { BlogCard } from "@/components/blog/blog-card";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { SectionContainer } from "@/components/layout/section-container";
import { getAllPosts } from "@/lib/blog/posts";

const DESCRIPTION =
  "Notes from building software, including architecture decisions, debugging, delivery tradeoffs, and the practical work behind shipped products.";

export const metadata: Metadata = {
  title: "Writing",
  description: DESCRIPTION,
  alternates: { canonical: "/blog" },
  openGraph: {
    title: "Writing — Akxost",
    description: DESCRIPTION,
    url: "/blog",
  },
};

export default function BlogPage() {
  const posts = getAllPosts();

  return (
    <div className="relative min-h-screen text-foreground">
      <Header />
      <SectionContainer>
        <div className="max-w-3xl">
          <h1 className="editorial-title">Writing</h1>
          <p className="section-copy mt-4 text-sm sm:text-base">
            Short writing on architecture decisions, debugging, delivery
            tradeoffs, and the engineering work behind shipped software.
          </p>
        </div>

        <div className="mt-10 divide-y divide-border border-y border-border">
          {posts.map((post) => (
            <Link
              className="editorial-row gesture-link block px-2 sm:px-4"
              data-reveal
              key={post.slug}
              href={`/blog/${post.slug}`}
            >
              <BlogCard heading={2} post={post} />
            </Link>
          ))}
        </div>
      </SectionContainer>
      <Footer />
    </div>
  );
}
