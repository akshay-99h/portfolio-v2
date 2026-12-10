import { ArrowLeft, ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import {
  EmployeeAttendanceDemo,
  ProjectScenario,
} from "@/components/sections/project-demo";
import demoStyles from "@/components/sections/project-demo.module.css";
import {
  CarpoolSample,
  CohortSample,
  LinkProfileSample,
  PatternGardenSample,
  PromptLibrarySample,
  PropertySearchSample,
  RoutePlaybackSample,
} from "@/components/sections/project-sample-tools";
import styles from "@/components/sections/studio-pages.module.css";
import { getProjectCase, PROJECT_CASES } from "@/lib/data/project-cases";

type DemoPageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return PROJECT_CASES.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: DemoPageProps): Promise<Metadata> {
  const study = getProjectCase((await params).slug);
  if (!study) return {};
  return {
    title: `${study.name} Demo`,
    description: study.walkthrough.setup,
    robots: { index: false, follow: true },
  };
}

type ProjectCase = NonNullable<ReturnType<typeof getProjectCase>>;

function DemoContent({ study }: { study: ProjectCase }) {
  if (study.builtInDemo === "/demos/hackathon") {
    return (
      <>
        <iframe
          className={demoStyles.embedded}
          src={study.builtInDemo}
          title="Interactive Open Circuit hackathon portal"
        />
        <Link href={study.builtInDemo} className={styles.projectLink}>
          Open full-page demo <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </>
    );
  }

  if (study.builtInDemo === "/") {
    return (
      <section className={styles.caseArtifact} aria-labelledby="demo-guide">
        <h2 id="demo-guide">What to try</h2>
        <ol>
          {study.walkthrough.choices.map(([label, value]) => (
            <li key={label}>
              <h3>{label}</h3>
              <p>{value}</p>
            </li>
          ))}
        </ol>
        <Link href="/" className={styles.projectLink}>
          Start the tour <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </section>
    );
  }

  switch (study.projectSlug) {
    case "employee-attendance":
      return <EmployeeAttendanceDemo />;
    case "carpool":
      return <CarpoolSample />;
    case "link-awesome":
      return <LinkProfileSample />;
    case "cohortlab":
      return <CohortSample />;
    case "chrono-explorers":
      return <PatternGardenSample />;
    case "roamline":
      return <RoutePlaybackSample />;
    case "big-buck-real-estates":
      return <PropertySearchSample />;
    case "verve":
    case "voxa":
    case "relume":
    case "flair":
      return <PromptLibrarySample library={study.projectSlug} />;
    default:
      return <ProjectScenario choices={study.walkthrough.choices} />;
  }
}

export default async function DemoPage({ params }: DemoPageProps) {
  const study = getProjectCase((await params).slug);
  if (!study) notFound();

  return (
    <div className={styles.page}>
      <Header />
      <main className={`${styles.container} ${styles.caseStudy}`}>
        <Link href={`/projects/${study.slug}`} className={styles.projectLink}>
          <ArrowLeft size={17} aria-hidden="true" /> {study.name} case study
        </Link>
        <header className={styles.caseHeader}>
          <div>
            <h1 className={styles.heading}>{study.walkthrough.title}</h1>
            <p className={styles.lede}>{study.walkthrough.setup}</p>
          </div>
        </header>

        <DemoContent study={study} />

        <div className={styles.caseNext}>
          <Link href="/projects" className={styles.projectLink}>
            See all work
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
