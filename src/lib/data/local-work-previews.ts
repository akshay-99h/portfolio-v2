import type { WORK_PREVIEWS } from "./work-catalog";

type WorkDemo = (typeof WORK_PREVIEWS)[number];
type WorkSlug = Exclude<WorkDemo, { demo: string }>["slug"];
type LocalRoute = readonly [port: number, path: `/${string}`];

const localRoutes = {
  roamline: [41905, "/studio?sample=1"],
  diffguard: [43304, "/"],
  cohortlab: [41927, "/"],
  "tool-selector": [41742, "/start#roadmap"],
  "big-buck-real-estates": [41865, "/"],
  shiftfair: [41862, "/"],
  "akxost-os": [41904, "/"],
  comqui: [41925, "/"],
  "api-contract-desk": [41843, "/"],
  "interview-dojo": [41901, "/practice"],
  "invoice-generator": [41743, "/invoices/demo-draft"],
  "reconcile-desk": [41844, "/"],
  patchbay: [41906, "/demo"],
  "supplier-catalog-cleaner": [41903, "/"],
  "chrono-explorers": [41948, "/game"],
  barwise: [41922, "/"],
  pressroom: [41923, "/items"],
  tokenmax: [41911, "/"],
  "ai-friendliness-benchmark": [41924, "/"],
  "routine-forge": [41912, "/"],
  verve: [41907, "/preview"],
  voxa: [41910, "/app"],
  relume: [41909, "/app"],
  flair: [41908, "/app"],
} satisfies Partial<Record<WorkSlug, LocalRoute>>;

const otherLocalRoutes: Readonly<Record<string, LocalRoute>> = {
  "employee-attendance": [41931, "/"],
  "budget-2025": [42642, "/landing"],
  carpool: [41932, "/demo"],
  "god-of-photon": [41933, "/"],
  "link-awesome": [41934, "/"],
  vastutva: [41935, "/sample"],
  "raksha-ai": [41936, "/sample/"],
  "avalanche-defense": [41950, "/"],
  "blizzard-market": [41951, "/"],
  "frost-runner": [41952, "/"],
  "ice-climber-clicker": [41953, "/"],
  "puzzle-drift": [41954, "/"],
  "snow-heist": [41955, "/"],
  "squad-rescue-relay": [41956, "/"],
  "tap-to-thaw": [41957, "/"],
};

export function localWorkPreview(slug: string) {
  const routes: Readonly<Record<string, LocalRoute>> = {
    ...localRoutes,
    ...otherLocalRoutes,
  };
  const route = Object.hasOwn(routes, slug) ? routes[slug] : undefined;
  if (!route) return undefined;
  const [port, path] = route;
  return `http://127.0.0.1:${port}${path}`;
}
