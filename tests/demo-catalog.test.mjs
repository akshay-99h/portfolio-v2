import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { GAME_DEMOS } from "../src/lib/data/game-demos.ts";
import { projectCasePath } from "../src/lib/data/project-case-path.ts";
import { PROJECT_WALKTHROUGHS } from "../src/lib/data/project-walkthroughs.ts";
import { PROJECTS } from "../src/lib/data/projects.ts";
import { WORK_PREVIEWS } from "../src/lib/data/work-catalog.ts";
import { liveWorkSite } from "../src/lib/data/work-live-sites.ts";

const catalog = new Set(
  [...PROJECTS, ...WORK_PREVIEWS].map((project) => project.slug),
);
test("Work and demos have the same projects, including client sites and games", () => {
  assert.deepEqual(new Set(Object.keys(PROJECT_WALKTHROUGHS)), catalog);
  for (const slug of [
    ...Object.keys(GAME_DEMOS),
    "xpresseato",
    "shipcouriers",
    "garima-setu",
    "zen-imf",
  ]) {
    assert.ok(catalog.has(slug), slug);
  }
  const routes = [...catalog].map((slug) => `${projectCasePath(slug)}/demo`);
  assert.equal(new Set(routes).size, catalog.size);
  assert.ok(routes.includes("/projects/catalog-cleaner/demo"));
  assert.equal(liveWorkSite("xpresseato"), undefined);
});
test("each project has a distinct preview with an image on disk", () => {
  assert.equal(WORK_PREVIEWS.length, catalog.size);
  assert.deepEqual(new Set(WORK_PREVIEWS.map(({ slug }) => slug)), catalog);
  for (const preview of WORK_PREVIEWS) {
    assert.ok(
      existsSync(
        new URL(`../public/work-previews/${preview.image}`, import.meta.url),
      ),
      preview.slug,
    );
    assert.ok(preview.alt.trim());
  }
});
