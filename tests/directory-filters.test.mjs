import assert from "node:assert/strict";
import { test } from "node:test";
import {
  filterSuffix,
  matchProjects,
  readFilters,
  searchLimit,
} from "../src/lib/data/directory-filters.ts";

test("filtered directory links round-trip safely across demos and case studies", () => {
  const filters = { query: "C++ & data #1", category: "developer" };
  assert.deepEqual(readFilters(filterSuffix(filters)), filters);
  assert.equal(
    filterSuffix(
      readFilters("?return=https://example.org&category=constructor"),
    ),
    "",
  );
  assert.equal(readFilters(`?q=${"a".repeat(1000)}`).query.length, searchLimit);
});
test("search terms can span title, stack, category and hyphenated slugs", () => {
  assert.ok(matchProjects("  api  desk ")(["api-contract-desk", "data"]));
  assert.ok(matchProjects("Café rota")(["Cafe", "weekly rota"]));
  assert.ok(!matchProjects("API Swift")(["API", "Next.js"]));
});
