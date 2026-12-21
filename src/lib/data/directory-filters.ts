import { WORK_CATEGORIES, type WorkCategory } from "./work-categories.ts";

export type DirectoryFilters = {
  category: WorkCategory | "all";
  query: string;
};
export const searchLimit = 100;

export function readFilters(search: string): DirectoryFilters {
  const params = new URLSearchParams(search);
  const category = WORK_CATEGORIES.find(
    ({ id }) => id === params.get("category"),
  );
  return {
    category: category?.id ?? "all",
    query: (params.get("q") ?? "").slice(0, searchLimit),
  };
}

// Only carry directory filters between pages. Destination paths always come
// from the catalogue, never a return URL supplied by a visitor.
export function filterSuffix({ category, query }: DirectoryFilters) {
  const params = new URLSearchParams();
  if (category !== "all") params.set("category", category);
  if (query) params.set("q", query);
  return params.size ? `?${params}` : "";
}

function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}+#]+/gu, " ")
    .trim();
}

export function matchProjects(query: string) {
  const words = normalize(query).split(" ");
  return (values: readonly string[]) => {
    const haystack = normalize(values.join(" "));
    return words.every((word) => haystack.includes(word));
  };
}
