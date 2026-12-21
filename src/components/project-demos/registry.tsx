import type { ComponentType } from "react";
import { ChronoPuzzles } from "@/components/game-demos/chrono-explorers/chrono-puzzles";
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
import {
  AprilBudget,
  CostReport,
  FloorPlan,
} from "@/components/project-demos/visualizations";
import { EmployeeAttendanceDemo } from "@/components/sections/project-demo";
import { PropertySearchSample } from "@/components/sections/project-sample-tools";
import { type GameDemoSlug, isGameDemo } from "@/lib/data/game-demos";
import type { ProjectSlug } from "@/lib/data/project-walkthroughs";
import { CarpoolSample } from "./carpool";
import { CohortSample } from "./cohortlab/report";
import { InvoiceDesk } from "./invoice";
import { LinkProfileSample } from "./profile/profile";
import { PromptLibrarySample } from "./prompt-library";
import { RoutePlaybackSample } from "./roamline/playback";

type Demo = ComponentType | `/${string}`;

// A new case needs a real component or an in-portfolio player. Games use their
// own typed list so the embedded and full-page players always share a route.
const samples = {
  akxost: "/world",
  "open-circuit": "/demos/hackathon",
  "api-contract-desk": "/samples/api-contract-desk/index.html",
  "reconcile-desk": "/samples/reconcile-desk/index.html",
  comqui: BasketDesk,
  "invoice-generator": InvoiceDesk,
  shiftfair: CafeRota,
  "supplier-catalog-cleaner": CatalogImport,
  pressroom: EditorialInbox,
  "akxost-os": ReviewEdit,
  "god-of-photon": RuntimeSnapshot,
  "tool-selector": DeliveryBrief,
  diffguard: DiffReview,
  patchbay: ImageWorkflow,
  tokenmax: SessionMeter,
  "ai-friendliness-benchmark": VerificationReport,
  "interview-dojo": PracticeRound,
  "routine-forge": PracticePlan,
  "raksha-ai": GuidedEnquiry,
  "budget-2025": AprilBudget,
  vastutva: FloorPlan,
  barwise: CostReport,
  shipcouriers: CourierQuotes,
  xpresseato: OrderQueue,
  "zen-imf": ZenDirectory,
  "garima-setu": FoundationIntake,
  "employee-attendance": EmployeeAttendanceDemo,
  carpool: CarpoolSample,
  "link-awesome": LinkProfileSample,
  cohortlab: CohortSample,
  "chrono-explorers": ChronoPuzzles,
  roamline: RoutePlaybackSample,
  "big-buck-real-estates": PropertySearchSample,
  verve: () => <PromptLibrarySample library="verve" />,
  voxa: () => <PromptLibrarySample library="voxa" />,
  relume: () => <PromptLibrarySample library="relume" />,
  flair: () => <PromptLibrarySample library="flair" />,
} satisfies Record<Exclude<ProjectSlug, GameDemoSlug>, Demo>;

export function projectDemo(slug: ProjectSlug): Demo {
  return isGameDemo(slug) ? `/demos/games/${slug}` : samples[slug];
}
