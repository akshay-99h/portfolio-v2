import { ArrowDown, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { CapabilityPanel } from "./capability-panel";
import { type PortfolioMode, portfolioContent } from "./content";
import { OrbitBackdrop } from "./orbit-backdrop";
import styles from "./portfolio.module.css";

export function PortfolioLanding({ mode }: { mode: PortfolioMode }) {
  const content = portfolioContent[mode];

  return (
    <main id="portfolio-main">
      <section className={styles.hero} aria-labelledby="portfolio-title">
        <OrbitBackdrop mode={mode} />
        <div className={`${styles.shell} ${styles.heroCopy}`}>
          <h1 id="portfolio-title">
            {content.title[0]} <span>{content.title[1]}</span>
          </h1>
          <p>{content.description}</p>
          <div className={styles.heroActions}>
            <Link href={content.contact} className={styles.primary}>
              Let’s talk <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
            <a href="#capabilities" className={styles.secondary}>
              Explore capabilities <ArrowDown size={16} aria-hidden="true" />
            </a>
          </div>
        </div>
        <div
          className={`${styles.shell} ${styles.panelWrap}`}
          id="capabilities"
        >
          <CapabilityPanel mode={mode} />
        </div>
      </section>

      <section
        className={`${styles.shell} ${styles.approach}`}
        id="approach"
        aria-labelledby="approach-title"
      >
        <div className={styles.approachTitle}>
          <p>Approach</p>
          <h2 id="approach-title">{content.approachTitle}</h2>
        </div>
        <dl className={styles.approachList}>
          {content.steps.map(([label, description]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{description}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section
        className={`${styles.shell} ${styles.invitation}`}
        aria-labelledby="invitation-title"
      >
        <h2 id="invitation-title">{content.invitation}</h2>
        <Link href={content.contact} className={styles.primary}>
          Get in touch <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </section>
    </main>
  );
}
