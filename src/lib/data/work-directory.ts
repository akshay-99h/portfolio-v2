import { isGameDemo } from "./game-demos.ts";
import { PROJECT_CASES } from "./project-cases.ts";
import { FEATURED_PROJECTS, PROJECTS } from "./projects.ts";
import { WORK_PREVIEWS } from "./work-catalog.ts";
import { WORK_CATEGORIES, workCategory } from "./work-categories.ts";

const projects = new Map(PROJECTS.map((project) => [project.slug, project]));
const previews = new Map<string, (typeof WORK_PREVIEWS)[number]>(
  WORK_PREVIEWS.map((preview) => [preview.slug, preview]),
);

export const FEATURED_WORK = FEATURED_PROJECTS.map(({ slug }) => {
  const preview = previews.get(slug);
  if (!preview) throw new Error(`No featured screenshot for ${slug}`);
  return preview;
});

// The server sends only the text and thumbnails needed for the directory.
// Full studies and interactive samples stay on their own routes.
const demos = PROJECT_CASES.map((study) => {
  const { projectSlug: slug } = study;
  const project = projects.get(slug);
  const preview = previews.get(slug);
  const category = workCategory(slug, project?.group);
  const title = isGameDemo(slug) ? study.summary : study.walkthrough.title;
  return {
    category,
    slug,
    name: study.name,
    title,
    image: preview?.image,
    keywords: [
      study.slug,
      study.stack,
      study.summary,
      project?.platform,
      project?.details,
    ]
      .filter(Boolean)
      .join(" "),
  };
});

export const DEMO_GROUPS = WORK_CATEGORIES.map(({ id, name }) => ({
  id,
  name,
  entries: demos.filter((demo) => demo.category === id),
}));

export type DemoGroup = (typeof DEMO_GROUPS)[number];
