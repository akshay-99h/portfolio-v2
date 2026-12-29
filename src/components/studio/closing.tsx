import Link from "next/link";
import pages from "./pages.module.css";
import styles from "./studio.module.css";

/** The last thing on a page: one question and where to go next. */
export function Closing({ href, label }: { href: string; label: string }) {
  return (
    <section className={styles.close} aria-labelledby="closing">
      <div className={`${styles.shell} ${pages.closing}`}>
        <h2 id="closing">Have something to launch?</h2>
        <div>
          <Link href="/contact" className={styles.primary}>
            Start a project
          </Link>
          <Link href={href} className={styles.secondary}>
            {label}
          </Link>
        </div>
      </div>
    </section>
  );
}
