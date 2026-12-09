import type { WORK_PREVIEWS } from "./work-catalog";

type WorkSlug = (typeof WORK_PREVIEWS)[number]["slug"];
type LocalRoute = readonly [port: number, path: `/${string}`];

const localRoutes = {
  roamline: [41905, "/studio?sample=1"],
  diffguard: [41857, "/"],
  cohortlab: [41842, "/"],
  "tool-selector": [41742, "/start#roadmap"],
  "big-buck-real-estates": [41859, "/desk/follow-ups"],
  shiftfair: [41858, "/"],
  "akxost-os": [41904, "/"],
  comqui: [41921, "/"],
  "api-contract-desk": [41843, "/"],
  "interview-dojo": [41901, "/practice"],
  "invoice-generator": [41743, "/invoices/demo-draft"],
  "reconcile-desk": [41844, "/"],
  patchbay: [41906, "/demo"],
  "supplier-catalog-cleaner": [41903, "/"],
  "chrono-explorers": [41913, "/game"],
  barwise: [41922, "/"],
  pressroom: [41923, "/items"],
  tokenmax: [41911, "/"],
  "ai-friendliness-benchmark": [41924, "/"],
  "routine-forge": [41912, "/"],
  verve: [41907, "/preview"],
  voxa: [41910, "/app"],
  relume: [41909, "/app"],
  flair: [41908, "/app"],
} satisfies Record<WorkSlug, LocalRoute>;

export function localWorkPreview(slug: WorkSlug) {
  const [port, path] = localRoutes[slug];
  return `http://127.0.0.1:${port}${path}`;
}
