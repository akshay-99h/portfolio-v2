import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { projectCasePath } from "@/lib/data/project-case-path";
import pages from "./pages.module.css";
import type { Product } from "./work";

export function ProductTile({
  product,
  wide = false,
  first = false,
}: {
  product: Product;
  wide?: boolean;
  first?: boolean;
}) {
  const { slug, name, text, href, image, alt, color, dark } = product;
  return (
    <article
      id={slug}
      className={pages.tile}
      data-wide={wide || undefined}
      data-dark={dark || undefined}
      style={{ "--tile": color } as CSSProperties}
    >
      <div className={pages.tileText}>
        <h3>{name}</h3>
        <p>{text}</p>
        <div>
          <a
            href={href}
            {...(href.startsWith("/")
              ? {}
              : { target: "_blank", rel: "noreferrer" })}
          >
            Try it<span className="sr-only">: {name}</span>
            <ArrowUpRight size={18} aria-hidden="true" />
          </a>
          <Link href={projectCasePath(slug)}>
            How we made it<span className="sr-only">: {name}</span>
          </Link>
        </div>
      </div>
      <div className={pages.tileImage}>
        <Image
          src={image}
          alt={alt}
          fill
          preload={first}
          sizes={
            wide
              ? "(max-width: 900px) 92vw, 760px"
              : "(max-width: 900px) 92vw, 600px"
          }
        />
      </div>
    </article>
  );
}
