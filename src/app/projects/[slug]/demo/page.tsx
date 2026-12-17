import { ArrowLeft, ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChronoPuzzles } from "@/components/game-demos/chrono-explorers/chrono-puzzles";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import {
  CourierQuotes,
  FoundationIntake,
  OrderQueue,
  ZenDirectory,
} from "@/components/project-demos/client-sites";
import {
  DeliveryBrief,
  DiffReview,
  ReviewEdit,
  RuntimeSnapshot,
} from "@/components/project-demos/dev-tools";
import {
  BasketDesk,
  CafeRota,
  CatalogImport,
  EditorialInbox,
  InvoiceDesk,
} from "@/components/project-demos/operations";
import {
  GuidedEnquiry,
  PracticePlan,
  PracticeRound,
} from "@/components/project-demos/practice";
import {
  ImageWorkflow,
  SessionMeter,
  VerificationReport,
} from "@/components/project-demos/reports";
import { Resettable } from "@/components/project-demos/sample";
import {
  AprilBudget,
  CostReport,
  FloorPlan,
} from "@/components/project-demos/visualizations";
import {
  EmployeeAttendanceDemo,
  ProjectScenario,
} from "@/components/sections/project-demo";
import demoStyles from "@/components/sections/project-demo.module.css";
import {
  CarpoolSample,
  CohortSample,
  LinkProfileSample,
  PromptLibrarySample,
  PropertySearchSample,
  RoutePlaybackSample,
} from "@/components/sections/project-sample-tools";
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

type ProjectCase = NonNullable<ReturnType<typeof getProjectCase>>;

function DemoContent({ study }: { study: ProjectCase }) {
  const game = isGameDemo(study.projectSlug);
  const frame = game ? `/demos/games/${study.projectSlug}` : study.builtInDemo;
  if (frame) {
    return (
      <>
        <iframe
          className={demoStyles.embedded}
          src={frame}
          title={game ? `Play ${study.name}` : `Interactive ${study.name} demo`}
        />
        <a href={frame} className={styles.projectLink}>
          {game ? "Open full-page game" : "Open full-page demo"}{" "}
          <ArrowUpRight size={17} aria-hidden="true" />
        </a>
      </>
    );
  }

  switch (study.projectSlug) {
    case "comqui":
      return <BasketDesk />;
    case "invoice-generator":
      return <InvoiceDesk />;
    case "shiftfair":
      return <CafeRota />;
    case "supplier-catalog-cleaner":
      return <CatalogImport />;
    case "pressroom":
      return <EditorialInbox />;
    case "akxost-os":
      return <ReviewEdit />;
    case "god-of-photon":
      return <RuntimeSnapshot />;
    case "tool-selector":
      return <DeliveryBrief />;
    case "diffguard":
      return <DiffReview />;
    case "patchbay":
      return <ImageWorkflow />;
    case "tokenmax":
      return <SessionMeter />;
    case "ai-friendliness-benchmark":
      return <VerificationReport />;
    case "interview-dojo":
      return <PracticeRound />;
    case "routine-forge":
      return <PracticePlan />;
    case "raksha-ai":
      return <GuidedEnquiry />;
    case "budget-2025":
      return <AprilBudget />;
    case "vastutva":
      return <FloorPlan />;
    case "barwise":
      return <CostReport />;
    case "shipcouriers":
      return <CourierQuotes />;
    case "xpresseato":
      return <OrderQueue />;
    case "zen-imf":
      return <ZenDirectory />;
    case "garima-setu":
      return <FoundationIntake />;
    case "employee-attendance":
      return <EmployeeAttendanceDemo />;
    case "carpool":
      return <CarpoolSample />;
    case "link-awesome":
      return <LinkProfileSample />;
    case "cohortlab":
      return <CohortSample />;
    case "chrono-explorers":
      return <ChronoPuzzles />;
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

  const game = isGameDemo(study.projectSlug)
    ? GAME_DEMOS[study.projectSlug]
    : null;

  return (
    <div className={styles.page}>
      <Header />
      <main className={`${styles.container} ${styles.caseStudy}`}>
        <Link href={`/projects/${study.slug}`} className={styles.projectLink}>
          <ArrowLeft size={17} aria-hidden="true" /> {study.name} case study
        </Link>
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

        {game ||
        study.builtInDemo ||
        study.projectSlug === "employee-attendance" ? (
          <DemoContent study={study} />
        ) : (
          <Resettable key={study.slug}>
            <DemoContent study={study} />
          </Resettable>
        )}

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
