import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { CubeMark } from "@/components/layout/brand-wordmark";
import { type PortfolioMode, portfolioContent } from "./content";
import styles from "./portfolio.module.css";

export function PortfolioShell({
  mode,
  children,
}: {
  mode: PortfolioMode;
  children: ReactNode;
}) {
  const isSecurity = mode === "security";
  const home = isSecurity ? "/security" : "/";
  const other = isSecurity ? "/" : "/security";
  const otherLabel = isSecurity ? "Portfolio" : "Security & Cloud";
  const { contact } = portfolioContent[mode];

  return (
    <div className={styles.site} data-portfolio-mode={mode}>
      <a className={styles.skip} href="#portfolio-main">
        Skip to content
      </a>
      <header className={styles.header}>
        <div className={`${styles.shell} ${styles.headerInner}`}>
          <Link
            href={home}
            className={styles.brand}
            aria-label={
              isSecurity ? "AKXOST Security & Cloud home" : "AKXOST home"
            }
          >
            <CubeMark className={styles.mark} />
            <span>
              AKXOST{isSecurity && <small>Security &amp; Cloud</small>}
            </span>
          </Link>
          <nav aria-label="Main" className={styles.nav}>
            <Link href={`${home}#capabilities`}>Services</Link>
            {!isSecurity && <Link href="/projects">Work</Link>}
            {!isSecurity && <Link href="/demos">Demos</Link>}
            <Link href={other} aria-label={otherLabel}>
              {isSecurity ? (
                otherLabel
              ) : (
                <span>
                  Security<span className={styles.cloud}> &amp; Cloud</span>
                </span>
              )}
            </Link>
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
            {!isSecurity && <Link href="/projects">Work</Link>}
            <Link href={other}>{otherLabel}</Link>
            <Link href="/blog">Writing</Link>
            <Link href={contact}>Contact</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
