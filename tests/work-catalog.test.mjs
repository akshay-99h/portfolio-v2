import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { WORLD_FINDS, WORLD_STOPS } from "../src/lib/data/developer-world.ts";
import { projectCasePath } from "../src/lib/data/project-case-path.ts";
import { PROJECT_WALKTHROUGHS } from "../src/lib/data/project-walkthroughs.ts";
import { FEATURED_PROJECTS, PROJECTS } from "../src/lib/data/projects.ts";
import { WORK_PREVIEWS } from "../src/lib/data/work-catalog.ts";
import { liveWorkSite } from "../src/lib/data/work-live-sites.ts";

const catalog = new Set(
  [...PROJECTS, ...WORK_PREVIEWS].map((project) => project.slug),
);
test("Every client site, app and game has a unique case study", () => {
  assert.deepEqual(new Set(Object.keys(PROJECT_WALKTHROUGHS)), catalog);
  for (const slug of [
    "frost-runner",
    "tap-to-thaw",
    "xpresseato",
    "shipcouriers",
    "garima-setu",
    "zen-imf",
  ]) {
    assert.ok(catalog.has(slug), slug);
  }
  const routes = [...catalog].map((slug) => projectCasePath(slug));
  assert.equal(new Set(routes).size, catalog.size);
  assert.ok(routes.includes("/projects/catalog-cleaner"));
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

test("Featured is a shortlist of the catalogue", () => {
  const features = new Set(FEATURED_PROJECTS.map((p) => p.slug));
  assert.equal(features.size, FEATURED_PROJECTS.length);
  assert.ok(features.size < catalog.size);
  assert.equal(FEATURED_PROJECTS[0].slug, "open-circuit");
  for (const slug of features) assert.ok(catalog.has(slug));
});

test("project signs in the world lead to individual case studies", () => {
  const paths = new Set([...catalog].map(projectCasePath));
  const links = [...WORLD_FINDS, ...WORLD_STOPS]
    .map((p) => p.href)
    .filter((href) => href?.startsWith("/projects") && href !== "/projects");
  assert.ok(links.length > 0);
  for (const href of links) assert.ok(paths.has(href), href);
});
