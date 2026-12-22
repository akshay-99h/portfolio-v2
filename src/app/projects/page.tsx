import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { LegacyWorkLinks } from "@/components/projects/directory-link";
import work from "@/components/projects/work.module.css";
import styles from "@/components/sections/studio-pages.module.css";
import { projectCasePath } from "@/lib/data/project-case-path";
import { PROJECT_CASES } from "@/lib/data/project-cases";
import { FEATURED_WORK } from "@/lib/data/work-directory";
import { liveWorkSite } from "@/lib/data/work-live-sites";

const DESCRIPTION =
  "Featured software by Akshay Prabhat Mishra. See the design decisions behind each project and try the interactive demos.";

export const metadata: Metadata = {
  title: "Featured work",
  description: DESCRIPTION,
  alternates: { canonical: "/projects" },
  openGraph: {
    title: "Featured work | AKXOST",
    description: DESCRIPTION,
    url: "/projects",
  },
};

function BrowseDemos() {
  return (
    <Link href="/demos" className={work.preview}>
      Browse all {PROJECT_CASES.length} demos{" "}
      <ArrowRight aria-hidden="true" size={17} />
    </Link>
  );
}

function Feature({
  project,
  lead = false,
}: {
  project: (typeof FEATURED_WORK)[number];
  lead?: boolean;
}) {
  const path = projectCasePath(project.slug);
  const liveSite = liveWorkSite(project.slug);
  return (
    <article
      id={project.slug}
      className={
        lead ? `${styles.project} ${styles.featuredProject}` : styles.project
      }
    >
      <Link
        href={path}
        prefetch={false}
        aria-label={`Read the ${project.name} case study`}
      >
        <Image
          src={`/work-previews/${project.image}`}
          alt={project.alt}
          width={project.imageSize[0]}
          height={project.imageSize[1]}
          sizes={
            lead
              ? "(min-width: 1240px) 720px, (min-width: 577px) 55vw, 92vw"
              : "(min-width: 1240px) 580px, (min-width: 577px) 46vw, 92vw"
          }
          preload={lead}
          className={styles.projectImage}
        />
      </Link>
      <div className={styles.projectDetails}>
        <h2>{project.name}</h2>
        <p className={styles.projectDescription}>{project.description}</p>
        <p className={styles.projectStack}>{project.stack}</p>
        <div className={work.actions}>
          <Link
            href={`${path}/demo`}
            prefetch={false}
            className={work.preview}
            aria-label={`Try the ${project.name} demo`}
          >
            Try demo <ArrowRight aria-hidden="true" size={16} />
          </Link>
          <Link
            href={path}
            prefetch={false}
            className={styles.projectLink}
            aria-label={`${project.name} case study`}
          >
            Case study <ArrowRight aria-hidden="true" size={16} />
          </Link>
          {liveSite && (
            <a
              href={liveSite}
              className={styles.projectLink}
              aria-label={`Visit ${project.name}`}
            >
              Visit site <ArrowUpRight aria-hidden="true" size={16} />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

export default function ProjectsPage() {
  const [lead, ...more] = FEATURED_WORK;
  return (
    <div className={styles.page}>
      <Header />
      <main className={styles.container} data-directory="featured">
        <LegacyWorkLinks />
        <div className={styles.workToolbar}>
          <h1 className={styles.heading}>Featured work</h1>
          <div className={work.actions}>
            <BrowseDemos />
          </div>
        </div>
        <div className={work.feature}>
          <Feature project={lead} lead />
        </div>
        <div className={styles.workGrid}>
          {more.map((project) => (
            <Feature key={project.slug} project={project} />
          ))}
        </div>
        <div className={work.browse}>
          <BrowseDemos />
        </div>
      </main>
      <Footer />
    </div>
  );
}
