import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import { PARTNER_WORK, STUDIOS } from "@/lib/studios";
import pages from "./pages.module.css";
import styles from "./studio.module.css";

/** The two studios we work with, and what they have made. */
export function Partners() {
  return (
    <section
      className={`${styles.shell} ${pages.partners}`}
      aria-labelledby="partners"
    >
      <header>
        <h2 id="partners">Our partner studios</h2>
        <p>
          Some work needs people who do one thing every day. MAKX Studio makes
          the games and Appsylo makes the mobile apps. Tell us what you need,
          and we bring in the right team.
        </p>
      </header>
      <div className={pages.partnerList}>
        {STUDIOS.map((studio) => {
          if (studio.id === "akxost") return null;
          const { id, name, label, href, text } = studio;
          const work = PARTNER_WORK[id];
          return (
            <article key={id} data-studio={id}>
              <Image
                src={work.image}
                alt={work.alt}
                width={1280}
                height={853}
                sizes="(max-width: 760px) 92vw, 560px"
              />
              <div>
                <h3>{name}</h3>
                <p>{text}</p>
                <ul aria-label={`Made by ${name}`}>
                  {work.projects.map(([project, address]) => (
                    <li key={project}>
                      <a href={address}>{project}</a>
                    </li>
                  ))}
                  <li>
                    <a href={work.all}>All {label.toLowerCase()}</a>
                  </li>
                </ul>
                <a href={href} className={pages.partnerVisit}>
                  Visit {name}
                  <ArrowUpRight size={18} aria-hidden="true" />
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
