import { ArrowLeft, ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { DirectoryLink } from "@/components/projects/directory-link";
import work from "@/components/projects/work.module.css";
import styles from "@/components/sections/studio-pages.module.css";
import {
  getProjectCase,
  PROJECT_CASES,
  projectMetadata,
} from "@/lib/data/project-cases";
import { liveWorkSite } from "@/lib/data/work-live-sites";

type CaseStudyPageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return PROJECT_CASES.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: CaseStudyPageProps): Promise<Metadata> {
  const { slug } = await params;
  const study = getProjectCase(slug);
  return study ? projectMetadata(study, "case study") : {};
}

export default async function CaseStudyPage({ params }: CaseStudyPageProps) {
  const { slug } = await params;
  const study = getProjectCase(slug);
  if (!study) notFound();

  const liveSite = liveWorkSite(study.projectSlug);
  const demoHref = `/projects/${study.slug}/demo`;

  return (
    <div className={styles.page}>
      <Header />
      <main className={`${styles.container} ${styles.caseStudy}`}>
        <DirectoryLink
          filteredLabel={
            <>
              <ArrowLeft size={17} aria-hidden="true" /> Demo results
            </>
          }
          href="/demos"
          className={styles.projectLink}
        >
          <ArrowLeft size={17} aria-hidden="true" /> All demos
        </DirectoryLink>
        <header className={styles.caseHeader}>
          <div>
            <h1 className={styles.heading}>{study.name}</h1>
            <p className={styles.lede}>{study.summary}</p>
            {study.stack && (
              <p className={styles.projectStack}>{study.stack}</p>
            )}
          </div>
          <div className={work.actions}>
            <DirectoryLink className={work.preview} href={demoHref}>
              Try the demo
              <ArrowUpRight size={17} aria-hidden="true" />
            </DirectoryLink>
            {liveSite && (
              <a href={liveSite} className={styles.projectLink}>
                Visit site <ArrowUpRight aria-hidden="true" size={16} />
              </a>
            )}
          </div>
        </header>

        {study.screenshot && (
          <figure>
            <Image
              src={study.screenshot.src}
              alt={study.screenshot.alt}
              width={study.screenshot.width}
              height={study.screenshot.height}
              sizes="(min-width: 1100px) 1010px, 92vw"
              className={styles.projectImage}
              preload
            />
            <figcaption className={styles.caseCaption}>
              {study.screenshot.alt}
            </figcaption>
          </figure>
        )}

        <nav aria-label="In this case study" className={styles.caseNav}>
          <a className={styles.projectLink} href="#problem">
            The problem
          </a>
          <a className={styles.projectLink} href="#design-decisions">
            Design decisions
          </a>
          <a className={styles.projectLink} href="#artifact-heading">
            Walkthrough
          </a>
        </nav>
        <div className={styles.caseBody}>
          <div className={styles.caseNarrative}>
            <section aria-labelledby="problem">
              <h2 id="problem">The problem</h2>
              <p>{study.challenge}</p>
            </section>
            <section aria-labelledby="design-decisions">
              <h2 id="design-decisions">Design decisions</h2>
              <dl>
                {study.decisions.map(({ title, detail }) => (
                  <div key={title}>
                    <dt>{title}</dt>
                    <dd>{detail}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>
          <section
            className={styles.caseArtifact}
            aria-labelledby="artifact-heading"
          >
            <p>{study.artifact?.caption ?? "Walkthrough"}</p>
            <h2 id="artifact-heading">
              {study.artifact?.title ?? study.walkthrough.title}
            </h2>
            {!study.artifact && <p>{study.walkthrough.setup}</p>}
            <ol>
              {(
                study.artifact?.steps ??
                study.walkthrough.choices.map(([label, value]) => ({
                  label,
                  value,
                }))
              ).map(({ label, value }) => (
                <li key={label}>
                  <h3>{label}</h3>
                  <p>{value}</p>
                </li>
              ))}
            </ol>
            <DirectoryLink className={styles.projectLink} href={demoHref}>
              Try the demo <ArrowUpRight size={15} aria-hidden="true" />
            </DirectoryLink>
          </section>
        </div>
        <div className={styles.caseNext}>
          <Link href="/projects" className={styles.projectLink}>
            Featured work
          </Link>
          <Link href="/contact" className={styles.projectLink}>
            Start a conversation <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
