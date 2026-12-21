import { ArrowLeft, ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { projectDemo } from "@/components/project-demos/registry";
import { Resettable } from "@/components/project-demos/sample";
import { DirectoryLink } from "@/components/projects/directory-link";
import demoStyles from "@/components/sections/project-demo.module.css";
import styles from "@/components/sections/studio-pages.module.css";
import { GAME_DEMOS, isGameDemo } from "@/lib/data/game-demos";
import {
  getProjectCase,
  PROJECT_CASES,
  projectMetadata,
} from "@/lib/data/project-cases";

type DemoPageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return PROJECT_CASES.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: DemoPageProps): Promise<Metadata> {
  const study = getProjectCase((await params).slug);
  return study ? projectMetadata(study, "demo") : {};
}

export default async function DemoPage({ params }: DemoPageProps) {
  const study = getProjectCase((await params).slug);
  if (!study) notFound();

  const Demo = projectDemo(study.projectSlug);
  const game = isGameDemo(study.projectSlug)
    ? GAME_DEMOS[study.projectSlug]
    : null;

  return (
    <div className={styles.page}>
      <Header />
      <main
        className={`${styles.container} ${styles.caseStudy} ${demoStyles.demoPage}`}
      >
        <nav className={demoStyles.trail} aria-label="Demo navigation">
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
          <DirectoryLink
            href={`/projects/${study.slug}`}
            className={styles.projectLink}
          >
            {study.name} case study{" "}
            <ArrowUpRight size={16} aria-hidden="true" />
          </DirectoryLink>
        </nav>
        <header className={demoStyles.intro}>
          <div>
            <h1 className={styles.heading}>
              {game ? `Play ${game}` : study.walkthrough.title}
            </h1>
            <p className={styles.lede}>
              {game
                ? "Play below or open the game in full-page view."
                : study.walkthrough.setup}
            </p>
          </div>
        </header>

        <div data-project-demo={study.projectSlug}>
          {typeof Demo === "string" ? (
            <>
              <iframe
                className={demoStyles.embedded}
                src={Demo === "/world" ? "/world?embed=1" : Demo}
                title={
                  game ? `Play ${study.name}` : `Interactive ${study.name} demo`
                }
              />
              <a href={Demo} className={styles.projectLink}>
                {game ? "Open full-page game" : "Open full-page demo"}{" "}
                <ArrowUpRight size={17} aria-hidden="true" />
              </a>
            </>
          ) : study.projectSlug === "link-awesome" ? (
            <Demo />
          ) : (
            <Resettable key={study.slug}>
              <Demo />
            </Resettable>
          )}
        </div>

        <div className={styles.caseNext}>
          <DirectoryLink href="/projects" className={styles.projectLink}>
            See all work
          </DirectoryLink>
          <Link href="/contact" className={styles.projectLink}>
            Start a conversation <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
