import { ArrowLeft, ArrowUpRight } from "lucide-react";
import type { Metadata, Viewport } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Closing } from "@/components/studio/closing";
import pages from "@/components/studio/pages.module.css";
import styles from "@/components/studio/studio.module.css";
import { StudioPage } from "@/components/studio/studio-page";
import { product } from "@/components/studio/work";
import {
  getProjectCase,
  PROJECT_CASES,
  projectMetadata,
} from "@/lib/data/project-cases";
import { liveWorkSite } from "@/lib/data/work-live-sites";
import { DEMOS_URL } from "@/lib/seo";

export const viewport: Viewport = { themeColor: "#080d24" };

type CaseStudyPageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return PROJECT_CASES.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: CaseStudyPageProps): Promise<Metadata> {
  const { slug } = await params;
  const study = getProjectCase(slug);
  return study ? projectMetadata(study) : {};
}

export default async function CaseStudyPage({ params }: CaseStudyPageProps) {
  const { slug } = await params;
  const study = getProjectCase(slug);
  if (!study) notFound();

  const featured = product(study.projectSlug);
  const liveSite = featured?.href ?? liveWorkSite(study.projectSlug);
  const picture = featured
    ? { src: featured.image, alt: featured.alt, width: 1500, height: 1000 }
    : study.screenshot;

  return (
    <StudioPage>
      <main id="main">
        <div
          className={`${styles.night} ${pages.teamNight}`}
          data-night="solid"
        >
          <header className={`${styles.shell} ${pages.caseHero}`}>
            <Link href="/work" className={pages.back}>
              <ArrowLeft size={18} aria-hidden="true" /> All work
            </Link>
            <h1>{study.name}</h1>
            <p>{featured?.text ?? study.summary}</p>
            <nav aria-label={`Try ${study.name}`}>
              {liveSite ? (
                <a href={liveSite} className={styles.primary}>
                  Try it live
                  <ArrowUpRight size={18} aria-hidden="true" />
                </a>
              ) : null}
              <a
                href={
                  study.projectSlug === "akxost"
                    ? "/world"
                    : `${DEMOS_URL}/${study.slug}`
                }
                className={liveSite ? styles.secondary : styles.primary}
              >
                Try the demo
              </a>
            </nav>
          </header>
        </div>
        {picture ? (
          <div className={`${styles.shell} ${pages.casePicture}`}>
            <Image
              {...picture}
              sizes="(max-width: 1240px) 92vw, 1200px"
              preload
            />
          </div>
        ) : null}
        <div className={`${styles.shell} ${pages.caseBody}`}>
          <section>
            <h2>The problem</h2>
            <p>{study.challenge}</p>
          </section>
          <section>
            <h2>What we decided</h2>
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
        <Closing href="/work" label="See our work" />
      </main>
    </StudioPage>
  );
}
