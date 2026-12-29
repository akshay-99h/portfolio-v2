import { ArrowUpRight } from "lucide-react";
import { Host_Grotesk } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { BASICS } from "@/lib/data/resume";
import { PHASES, TEAM, WORK } from "./content";
import { Launch } from "./launch";
import { Reveal } from "./reveal";
import { SiteHeader } from "./site-header";
import { Solutions } from "./solutions";
import { StartForm } from "./start-form";
import styles from "./studio.module.css";

const hostGrotesk = Host_Grotesk({
  subsets: ["latin"],
  variable: "--font-studio",
  display: "swap",
});

export function StudioLanding() {
  return (
    <div className={`${hostGrotesk.variable} ${styles.site}`}>
      <a className={styles.skip} href="#solutions">
        Skip to solutions
      </a>
      <SiteHeader />
      <main>
        <Launch />
        <Solutions />
        <Reveal>
          <section
            className={`${styles.shell} ${styles.work}`}
            id="work"
            aria-labelledby="work-title"
          >
            <div className={styles.workIntro}>
              <h2 id="work-title">Products you can open right now</h2>
              <p>
                We designed, built and launched each of these. Try one before
                you talk to us.
              </p>
            </div>
            <ul>
              {WORK.map((product) => (
                <li key={product.name}>
                  <a href={product.href} target="_blank" rel="noreferrer">
                    <span className={styles.frame} data-frame>
                      <Image
                        src={product.image}
                        alt={product.alt}
                        fill
                        sizes="(max-width: 760px) 92vw, 680px"
                      />
                    </span>
                    <span className={styles.workName}>
                      {product.name}
                      <ArrowUpRight size={22} aria-hidden="true" />
                      <span className={styles.hidden}>Opens in a new tab</span>
                    </span>
                  </a>
                  <p>{product.text}</p>
                </li>
              ))}
            </ul>
            <p className={styles.more}>
              <Link href="/projects">See all our work</Link>
              <Link href="/demos">Try the interactive demos</Link>
            </p>
          </section>

          <section
            className={styles.team}
            id="team"
            aria-labelledby="team-title"
          >
            <div className={styles.shell}>
              <h2 id="team-title">One team, from plan to launch</h2>
              <p>
                Design, engineering, security and go-to-market work from the
                same plan. The people shaping your message sit with the people
                building your product, so nothing gets lost in a handover.
              </p>
              <table data-team>
                <caption className={styles.hidden}>
                  When each specialist works on your product
                </caption>
                <thead>
                  <tr>
                    <th scope="col">
                      <span className={styles.hidden}>Specialist</span>
                    </th>
                    <th scope="col">
                      <span className={styles.stageNames}>
                        {PHASES.map(({ name }) => (
                          <span key={name}>{name}</span>
                        ))}
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {TEAM.map(({ name, owns, spans }) => (
                    <tr key={name}>
                      <th scope="row">
                        {name}
                        <small>{owns}</small>
                      </th>
                      <td>
                        <span className={styles.hidden}>
                          {PHASES.filter((_, index) =>
                            spans.some(
                              ([from, to]) => from < index + 1 && to > index,
                            ),
                          )
                            .map((phase) => phase.name)
                            .join(", ")}
                        </span>
                        <span className={styles.lane} aria-hidden="true">
                          {spans.map(([from, to]) => (
                            <span
                              key={from}
                              data-span
                              style={{
                                left: `${from * 25}%`,
                                width: `${(to - from) * 25}%`,
                              }}
                            />
                          ))}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </Reveal>

        <section className={styles.close} aria-label="Start a project">
          <div className={styles.shell}>
            <StartForm />
          </div>
        </section>
      </main>
      <footer className={styles.footer}>
        <div className={styles.shell}>
          <p>AKXOST, {BASICS.location}</p>
          <nav aria-label="Footer">
            <Link href="/projects">Work</Link>
            <Link href="/demos">Demos</Link>
            <Link href="/blog">Writing</Link>
            <Link href="/contact">Contact</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
