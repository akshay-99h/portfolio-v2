import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { CubeMark } from "@/components/layout/brand-wordmark";
import { portfolioContent } from "./content";
import styles from "./portfolio.module.css";

export function PortfolioShell({ children }: { children: ReactNode }) {
  const { contact, name } = portfolioContent;
  return (
    <div className={styles.site}>
      <a className={styles.skip} href="#portfolio-main">
        Skip to content
      </a>
      <header className={styles.header}>
        <div className={`${styles.shell} ${styles.headerInner}`}>
          <Link href="/" className={styles.brand} aria-label={`AKXOST ${name}`}>
            <CubeMark className={styles.mark} />
            <span>
              AKXOST <small>{name}</small>
            </span>
          </Link>
          <nav aria-label="Main" className={styles.nav}>
            <Link href="/#capabilities">Services</Link>
            <Link href="/projects">Work</Link>
          </nav>
          <Link href={contact} className={styles.headerContact}>
            Contact <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </header>
      {children}
      <footer className={styles.footer}>
        <div className={`${styles.shell} ${styles.footerInner}`}>
          <p>
            AKXOST <span>New Delhi, India</span>
          </p>
          <nav aria-label="Footer">
            <Link href="/projects">Work</Link>
            <Link href="/blog">Writing</Link>
            <Link href={contact}>Contact</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
