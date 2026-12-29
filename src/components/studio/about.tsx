import Link from "next/link";
import { ABOUT } from "./content";
import { LineArt } from "./line-art";
import pages from "./pages.module.css";
import styles from "./studio.module.css";

export function About() {
  return (
    <main id="main">
      <div className={`${styles.night} ${pages.aboutNight}`} data-night="solid">
        <div className={`${styles.shell} ${pages.aboutHero}`}>
          <div>
            <h1>One team that stays until customers are using it</h1>
            <p>{ABOUT.intro}</p>
          </div>
          <div className={pages.aboutArt}>
            <LineArt name="cube" />
          </div>
        </div>
      </div>

      <div className={`${styles.shell} ${pages.about}`}>
        {ABOUT.sections.map(({ title, text, points }) => (
          <section key={title}>
            <div>
              <h2>{title}</h2>
              <p>{text}</p>
            </div>
            <ul>
              {points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <section className={styles.close} aria-labelledby="about-close">
        <div className={`${styles.shell} ${pages.aboutClose}`}>
          <h2 id="about-close">Have something to launch?</h2>
          <div>
            <Link href="/contact" className={styles.primary}>
              Start a project
            </Link>
            <Link href="/#work" className={styles.secondary}>
              See products we launched
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
