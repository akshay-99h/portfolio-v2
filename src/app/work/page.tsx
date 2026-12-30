import { ArrowUpRight } from "lucide-react";
import type { Viewport } from "next";
import { Closing } from "@/components/studio/closing";
import pages from "@/components/studio/pages.module.css";
import { ProductTile } from "@/components/studio/product-tile";
import styles from "@/components/studio/studio.module.css";
import { StudioPage } from "@/components/studio/studio-page";
import { WORK_GROUPS } from "@/components/studio/work";
import { pageMetadata } from "@/lib/seo";
import { STUDIOS } from "@/lib/studios";

export const metadata = pageMetadata({
  title: "Products we designed and built | AKXOST",
  description:
    "Travel films, hackathons, property desks, staff rotas and more. Open the products AKXOST designed and built, and see how we made them.",
  path: "/work",
});

export const viewport: Viewport = { themeColor: "#080d24" };

export default function WorkPage() {
  return (
    <StudioPage>
      <main id="main">
        <div
          className={`${styles.night} ${pages.teamNight}`}
          data-night="solid"
        >
          <header className={`${styles.shell} ${pages.intro}`}>
            <h1>Products you can open right now</h1>
            <p>
              Try them yourself, then read how we made them. That will tell you
              more about us than a pitch.
            </p>
          </header>
        </div>
        <div className={`${styles.shell} ${pages.work}`}>
          {WORK_GROUPS.map(({ title, text, products }, group) => (
            <section key={title} aria-labelledby={`group-${group}`}>
              <header>
                <h2 id={`group-${group}`}>{title}</h2>
                <p>{text}</p>
              </header>
              <div className={pages.tiles}>
                {products.map((product, index) => (
                  <ProductTile
                    key={product.slug}
                    product={product}
                    wide={products.length % 2 === 1 && index === 0}
                    first={group === 0 && index === 0}
                  />
                ))}
              </div>
            </section>
          ))}
          <section aria-labelledby="studios">
            <header>
              <h2 id="studios">Looking for games or apps?</h2>
              <p>Our two partner studios make those.</p>
            </header>
            <div className={pages.sisters}>
              {STUDIOS.slice(1).map(({ id, name, label, href, text }) => (
                <a key={id} href={href} data-studio={id}>
                  <h3>{name}</h3>
                  <p>{text}</p>
                  <span>
                    See the {label.toLowerCase()}
                    <ArrowUpRight size={18} aria-hidden="true" />
                  </span>
                </a>
              ))}
            </div>
          </section>
        </div>
        <Closing href="/solutions" label="See our solutions" />
      </main>
    </StudioPage>
  );
}
