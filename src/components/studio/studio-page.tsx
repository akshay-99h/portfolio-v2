import { Host_Grotesk } from "next/font/google";
import Link from "next/link";
import type { ReactNode } from "react";
import { BASICS } from "@/lib/data/resume";
import { DEMOS_URL } from "@/lib/seo";
import { STUDIOS } from "@/lib/studios";
import { SiteHeader } from "./site-header";
import styles from "./studio.module.css";

const hostGrotesk = Host_Grotesk({
  subsets: ["latin"],
  variable: "--font-studio",
  display: "swap",
});

/** The header, footer and type shared by every studio page. */
export function StudioPage({ children }: { children: ReactNode }) {
  return (
    <div className={`${hostGrotesk.variable} ${styles.site}`}>
      <a className={styles.skip} href="#main">
        Skip to content
      </a>
      <SiteHeader />
      {children}
      <footer className={styles.footer}>
        <div className={styles.shell}>
          <p>AKXOST, {BASICS.location}</p>
          <nav aria-label="Footer">
            <Link href="/solutions">Solutions</Link>
            <Link href="/work">Work</Link>
            <Link href="/team">Team</Link>
            <a href={DEMOS_URL}>Demos</a>
            <Link href="/blog">Writing</Link>
            <Link href="/contact">Start a project</Link>
          </nav>
          <nav aria-label="Our other studios">
            {STUDIOS.slice(1).map(({ id, label, name, href }) => (
              <a key={id} href={href}>
                {label} by {name}
              </a>
            ))}
          </nav>
        </div>
      </footer>
    </div>
  );
}
