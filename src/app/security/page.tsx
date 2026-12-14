import { ArrowDown, ArrowRight, ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SECURITY_WORK, securityProject } from "@/lib/data/security-work";
import styles from "./security.module.css";

const title = "Security, Compliance, Data Safety & Cloud Engineering";
const description =
  "AKXOST builds software with clear access rules, safer data handling, reviewable controls, and cloud deployment paths. Explore selected engineering case studies.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/security" },
  openGraph: { title, description, url: "/security", type: "website" },
  twitter: { title, description, card: "summary_large_image" },
};

const approach = [
  [
    "Security",
    "Define who can access or change data. Enforce the same rules wherever records, files, and actions are used.",
  ],
  [
    "Compliance workflows",
    "Keep the input, decision, and outcome traceable so another reviewer can follow the same steps.",
  ],
  [
    "Data safety",
    "Map where data goes, what is retained, and which steps can run locally. Build the product around those decisions.",
  ],
  [
    "Cloud engineering",
    "Design deployment, staging, and runtime checks together so the release process is clear and repeatable.",
  ],
] as const;

export default function SecurityPage() {
  const [feature] = SECURITY_WORK;
  const project = securityProject(feature.project);

  return (
    <main id="security-main">
      <section className={styles.hero} aria-labelledby="security-title">
        <div className={styles.shell}>
          <div className={styles.heroGrid}>
            <div>
              <h1 id="security-title">Security &amp; cloud engineering.</h1>
              <p className={styles.heroDescription}>
                We build software with clear access rules, safer data handling,
                and reliable deployments. The work below shows how those choices
                carry through to compliance and day-to-day operations.
              </p>
              <div className={styles.actions}>
                <a href="#work" className={styles.primary}>
                  Explore the work <ArrowDown size={17} aria-hidden="true" />
                </a>
                <Link href="/security/contact" className={styles.heroLink}>
                  Discuss a project{" "}
                  <ArrowUpRight size={17} aria-hidden="true" />
                </Link>
              </div>
            </div>
            <div className={styles.heroCase}>
              <div className={styles.heroCaseTitle}>
                <span>{project.name}</span>
                <span className={styles.heroCaseCategory}>
                  Security / Cloud
                </span>
              </div>
              {project.screenshot && (
                <Image
                  src={project.screenshot.src}
                  alt={project.screenshot.alt}
                  width={project.screenshot.width}
                  height={project.screenshot.height}
                  sizes="(max-width: 48rem) 92vw, 42vw"
                  preload
                />
              )}
              <Link
                href={`/security/${feature.slug}`}
                className={styles.heroCaseLink}
              >
                {feature.title} <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section
        id="work"
        className={`${styles.shell} ${styles.section}`}
        aria-labelledby="work-heading"
      >
        <div className={styles.sectionHeading}>
          <h2 id="work-heading">Selected work</h2>
          <p>
            What each project needed to protect, and how the design handled it.
          </p>
        </div>
        <ul className={styles.workList}>
          {SECURITY_WORK.map((work) => {
            const related = securityProject(work.project);
            return (
              <li key={work.slug}>
                <div className={styles.workMeta}>
                  <span>{related.name}</span>
                  <p>{work.topics.join(" · ")}</p>
                </div>
                <div className={styles.workCopy}>
                  <h3>
                    <Link
                      href={`/security/${work.slug}`}
                      className={styles.workLink}
                    >
                      {work.title} <ArrowRight size={19} aria-hidden="true" />
                    </Link>
                  </h3>
                  <p>{work.summary}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section
        id="approach"
        className={styles.approach}
        aria-labelledby="approach-heading"
      >
        <div className={`${styles.shell} ${styles.section}`}>
          <div className={styles.sectionHeading}>
            <h2 id="approach-heading">How we approach the work</h2>
            <Link
              href="/blog/deploy-node-aws-docker"
              className={styles.textLink}
            >
              Read about AWS deployment{" "}
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <dl className={styles.approachList}>
            {approach.map(([label, detail]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{detail}</dd>
              </div>
            ))}
          </dl>
          <div className={styles.cta}>
            <h2>Have a system to build or improve?</h2>
            <Link href="/security/contact" className={styles.primary}>
              Get in touch <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
