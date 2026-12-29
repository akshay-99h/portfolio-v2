import { getAllPosts, getPostBySlug } from "@/lib/blog/posts";
import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from "@/lib/og";

export const alt = "An article by AKXOST";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export function generateStaticParams() {
  return getAllPosts().map((post) => ({ slug: post.slug }));
}

/** Keep long copy from running past the image. */
function truncate(value: string, max: number) {
  if (value.length <= max) return value;
  return `${value.slice(0, max).replace(/[\s,;:.]*\s\S*$/, "")}…`;
}

type Props = { params: Promise<{ slug: string }> };

export default async function OpengraphImage({ params }: Props) {
  const { slug } = await params;

  let post: ReturnType<typeof getPostBySlug> | null = null;
  try {
    post = getPostBySlug(slug);
  } catch {
    post = null;
  }

  if (!post) {
    return renderOgImage({
      headline: "Notes from building products",
      shape: "bulb",
    });
  }

  return renderOgImage({
    headline: truncate(post.title, 72),
    note: truncate(post.excerpt, 110),
    shape: "bulb",
  });
}
