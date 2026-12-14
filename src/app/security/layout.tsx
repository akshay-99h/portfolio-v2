import { ArrowLeft, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { CubeMark } from "@/components/layout/brand-wordmark";
import styles from "./security.module.css";

export default function SecurityLayout({ children }: { children: ReactNode }) {
  return (
    <div className={styles.site}>
      <a className={styles.skip} href="#security-main">
        Skip to content
      </a>
      <header className={styles.header}>
        <div className={styles.shell}>
          <Link
            href="/security"
            className={styles.brand}
            aria-label="AKXOST Security and Cloud"
          >
            <CubeMark className={styles.mark} />
            <span>
              AKXOST <small>Security &amp; Cloud</small>
            </span>
          </Link>
          <nav aria-label="Security portfolio">
            <Link href="/security#work">Work</Link>
            <Link href="/security#approach">Approach</Link>
            <Link href="/security/contact" className={styles.navContact}>
              Contact <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </nav>
        </div>
      </header>
      {children}
      <footer className={styles.footer}>
        <div className={styles.shell}>
          <Link href="/" className={styles.textLink}>
            <ArrowLeft size={17} aria-hidden="true" /> AKXOST Studio
          </Link>
          <Link href="/projects" className={styles.textLink}>
            All projects <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </footer>
    </div>
  );
}
