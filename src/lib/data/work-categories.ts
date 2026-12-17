import type { Project } from "@/types/project";

export const WORK_CATEGORIES = [
  { id: "operations", name: "Business & operations" },
  { id: "developer", name: "Developer tools" },
  { id: "data", name: "Data & visualization" },
  { id: "community", name: "Events & community" },
  { id: "games", name: "Games & learning" },
  { id: "consumer", name: "Consumer apps" },
] as const;

export type WorkCategory = (typeof WORK_CATEGORIES)[number]["id"];

const groups: Record<Project["group"], WorkCategory> = {
  product: "operations",
  community: "community",
  lifestyle: "consumer",
  minigames: "games",
};

const overrides: Readonly<Record<string, WorkCategory>> = {
  akxost: "games",
  roamline: "data",
  cohortlab: "data",
  barwise: "data",
  diffguard: "developer",
  "tool-selector": "developer",
  "akxost-os": "developer",
  "api-contract-desk": "developer",
  patchbay: "developer",
  tokenmax: "developer",
  "ai-friendliness-benchmark": "developer",
  "god-of-photon": "developer",
  "raksha-ai": "developer",
  "chrono-explorers": "games",
  "interview-dojo": "games",
  "routine-forge": "games",
};

export function workCategory(
  slug: string,
  group: Project["group"] = "product",
) {
  return Object.hasOwn(overrides, slug) ? overrides[slug] : groups[group];
}
