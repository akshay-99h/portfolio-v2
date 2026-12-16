import { ArrowDown, Gamepad2, Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { portfolioContent } from "./content";
import styles from "./portfolio.module.css";

export function PortfolioLanding() {
  const content = portfolioContent;

  return (
    <main id="portfolio-main">
      <section className={styles.hero} aria-labelledby="portfolio-title">
        <div className={styles.landscape}>
          <Image
            src="/portfolio-media/alpine-drive.webp"
            alt=""
            fill
            preload
            unoptimized
          />
        </div>
        <div className={styles.shell}>
          <h1 id="portfolio-title">
            {content.title[0]} <em>{content.title[1]}</em>
          </h1>
          <p>{content.description}</p>
          <div className={styles.heroActions}>
            <a href="#capabilities" className={styles.primary}>
              What I do <ArrowDown size={17} aria-hidden="true" />
            </a>
            <Link
              href="/world?drive=akxost"
              prefetch={false}
              className={styles.secondary}
            >
              <Gamepad2 size={20} aria-hidden="true" /> Game mode
            </Link>
          </div>
        </div>
      </section>

      <section
        className={`${styles.shell} ${styles.services}`}
        id="capabilities"
        aria-labelledby="capabilities-title"
      >
        <div id="approach">
          <h2 id="capabilities-title">What I do</h2>
          <p>{content.approach}</p>
        </div>
        <div>
          {content.capabilities.map(([label, description]) => (
            <details key={label} name="capability">
              <summary>
                {label} <Plus size={21} aria-hidden="true" />
              </summary>
              <p>{description}</p>
            </details>
          ))}
        </div>
      </section>
    </main>
  );
}
