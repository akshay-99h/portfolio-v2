import { getProjectCase } from "./project-cases";

export const SECURITY_WORK = [
  {
    slug: "workspace-isolation",
    project: "catalog-cleaner",
    topics: ["Security", "Cloud"],
    title: "Isolate files and jobs by workspace",
    summary:
      "A spreadsheet import workflow with request-scoped ownership, bounded uploads, and private object storage.",
    risk: "An import combines uploaded supplier data, saved mappings, processing jobs, and generated downloads. If any one of those operations trusts a client-supplied workspace or job identifier, it can expose another workspace’s records.",
    controls: [
      [
        "Resolve ownership on the server",
        "Catalog Cleaner resolves each signed-in user’s workspace per request. Job lookups and storage keys use that same workspace boundary.",
      ],
      [
        "Bound the intake",
        "The upload path applies a deployment-specific size limit and reports invalid or duplicate source rows before export.",
      ],
      [
        "Keep storage and deployment responsibilities clear",
        "The documented Vercel setup uses Clerk for sign-in, PostgreSQL for job records, and private R2 storage for files. Generated downloads use signed URLs.",
      ],
    ],
    evidence:
      "The sample shows the import preview and source-row issue reports. The deployment guide also documents operational work around deletion and audit logging.",
  },
  {
    slug: "cloud-release-workflow",
    project: "akxost-studio",
    topics: ["Cloud", "Release engineering"],
    title: "Separate preview from production releases",
    summary:
      "A portfolio release workflow with GitHub review branches, Vercel previews, and explicit production URLs.",
    risk: "A suite of projects can have several versions online at once. A preview can be mistaken for the production release, and a search result or shared link can send visitors to the wrong environment.",
    controls: [
      [
        "Review the change in a preview",
        "The portfolio’s GitHub dev branch feeds Vercel preview builds. Production releases use the separate main branch.",
      ],
      [
        "Give each public page a canonical URL",
        "The portfolio generates canonical URLs and a sitemap for case studies. Interactive sample routes carry a noindex directive so case studies remain the primary search entries.",
      ],
      [
        "Host the sample alongside the case",
        "Embedded games and demos run on the portfolio origin. Work lists the verified production site separately when a project has one.",
      ],
    ],
    evidence:
      "The portfolio and its game demos share the same deployment. The Work index and the studio tour demonstrate how visitors move between the product evidence and a same-site sample.",
  },
  {
    slug: "change-review",
    project: "diffguard",
    topics: ["Security", "Engineering controls"],
    title: "Put sensitive changes first in review",
    summary:
      "A local Git review tool that ranks changed files and explains which signals drove each score.",
    risk: "When a change spans application code, configuration, and documentation, the volume can bury a small authorization edit or migration. A reviewer needs a triage order they can verify.",
    controls: [
      [
        "Prioritize likely high-impact changes",
        "The scorer incorporates change size and sensitivity signals for areas such as authentication, billing, migrations, and deployment.",
      ],
      [
        "Keep the reasoning visible",
        "The output shows the signals behind each score so a reviewer can use their knowledge of the codebase to decide what to inspect first.",
      ],
      [
        "Separate scoring from Git access",
        "The scoring model is pure and has its own tests. Git parsing and process execution stay in a separate layer.",
      ],
    ],
    evidence:
      "Try the sample review plan to see how a permission change is prioritized. The output is a review aid and leaves the approval decision with the reviewer.",
  },
  {
    slug: "data-minimization",
    project: "roamline",
    topics: ["Data safety"],
    title: "Process sensitive routes on the device",
    summary:
      "A browser-based route editor that removes privacy zones before preview and video export.",
    risk: "A travel recording can reveal a home address or a recurring route. Making a preview or a video also creates opportunities for those points to leave the input file and reach another surface.",
    controls: [
      [
        "Parse raw files inside the browser",
        "A web worker reads supported location files and normalizes them to one route format. The original file remains on the device.",
      ],
      [
        "Apply exclusions before rendering",
        "Privacy zones remove selected points before the shared preview and export renderer uses the route.",
      ],
      [
        "Document external requests",
        "The original Roamline app requests basemap tiles for the area on screen. The portfolio sample uses fictional route data.",
      ],
    ],
    evidence:
      "The case study describes the browser-to-video path. The demo uses a fictional journey with a timeline scrubber.",
  },
  {
    slug: "reconciliation-evidence",
    project: "reconcile-desk",
    topics: ["Compliance workflows", "Data quality"],
    title: "Trace a discrepancy back to its source",
    summary:
      "A browser-based reconciliation workflow with exact amount comparisons and source row references.",
    risk: "When two exports contain duplicate IDs or different amounts, pairing rows by position can hide exceptions and leave another reviewer unable to reproduce the decision.",
    controls: [
      [
        "Use stable transaction IDs",
        "The desk joins the two inputs by transaction ID and presents duplicate identifiers as ambiguous.",
      ],
      [
        "Compare exact minor units",
        "Integer minor units are used to compare two-decimal amounts without introducing binary rounding differences.",
      ],
      [
        "Preserve the trail to the input",
        "Missing and mismatched entries retain source line numbers so a reviewer can reproduce the comparison and decide how to handle the exception.",
      ],
    ],
    evidence:
      "The demo uses fictional ledgers. It shows how a mismatch and a duplicated identifier require different follow-up actions.",
  },
  {
    slug: "retry-safe-orders",
    project: "comqui",
    topics: ["Reliability", "Security"],
    title: "Protect inventory when a request is retried",
    summary:
      "A reservation API with authenticated order requests, atomic writes, and request idempotency.",
    risk: "A caller may retry after a connection drop even though the reservation already succeeded. A concurrent customer may also be competing for the last units of stock.",
    controls: [
      [
        "Authenticate catalog and order requests",
        "The API requires a configured bearer key for those endpoints.",
      ],
      [
        "Reserve the entire basket atomically",
        "SQLite applies inventory changes in one transaction, so a basket is either fully reserved or rejected.",
      ],
      [
        "Return the original result on retry",
        "The API uses an idempotency key to associate a retry with the original reservation receipt.",
      ],
    ],
    evidence:
      "The sample shows how repeat requests affect inventory. The original API has tests for transaction and retry behavior.",
  },
  {
    slug: "local-analysis",
    project: "cohortlab",
    topics: ["Data safety", "Data quality"],
    title: "Analyze event data without an upload",
    summary:
      "A cohort analysis tool that reads CSV files locally and makes period and denominator rules visible.",
    risk: "An events CSV can contain identifiers and revenue details. Sending it to an external analytics service expands the set of systems that handle it, and incomplete cohorts can also distort a report.",
    controls: [
      [
        "Process events in the browser",
        "Users map CSV fields and generate reports on their device. The workflow runs without an account or a file upload.",
      ],
      [
        "Make incomplete periods visible",
        "Cohorts that have yet to reach a later observation window have an unavailable value, distinct from measured zero retention.",
      ],
      [
        "Let the user control the export",
        "The computed report can be exported as JSON when the user chooses to share it.",
      ],
    ],
    evidence:
      "The sample report switches between retention periods and shows an observation window still in progress.",
  },
] as const;

export function getSecurityWork(slug: string) {
  return SECURITY_WORK.find((work) => work.slug === slug);
}

export function securityProject(projectSlug: string) {
  const project = getProjectCase(projectSlug);
  if (!project) throw new Error(`Missing portfolio case for ${projectSlug}`);
  return project;
}
