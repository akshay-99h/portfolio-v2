import { CASE_STUDIES } from "./case-studies";
import { isGameDemo } from "./game-demos";
import { projectCaseSlug } from "./project-case-path";
import { PROJECT_WALKTHROUGHS } from "./project-walkthroughs";
import { PROJECTS } from "./projects";
import { WORK_PREVIEWS } from "./work-catalog";

const embeddedTools: ReadonlyMap<string, string> = new Map([
  ["akxost", "/world"],
  ["api-contract-desk", "/samples/api-contract-desk/index.html"],
  ["reconcile-desk", "/samples/reconcile-desk/index.html"],
]);

const projects = new Map(PROJECTS.map((project) => [project.slug, project]));
const previews = new Map<string, (typeof WORK_PREVIEWS)[number]>(
  WORK_PREVIEWS.map((project) => [project.slug, project]),
);
const existing = new Map<string, (typeof CASE_STUDIES)[number]>(
  CASE_STUDIES.map((study) => [study.slug, study]),
);

export const PROJECT_CASES = [
  ...new Set([...previews.keys(), ...projects.keys()]),
].map((projectSlug) => {
  const slug = projectCaseSlug(projectSlug);
  const fullStudy = existing.get(slug);
  const project = projects.get(projectSlug);
  const preview = previews.get(projectSlug);
  const walkthrough = PROJECT_WALKTHROUGHS[projectSlug];
  if (!walkthrough)
    throw new Error(`Missing project walkthrough for ${projectSlug}`);

  const screenshot =
    fullStudy?.screenshot ??
    (preview && {
      src: `/work-previews/${preview.image}`,
      alt: preview.alt,
    });

  return {
    slug,
    projectSlug,
    name: fullStudy?.name ?? preview?.name ?? project?.name ?? slug,
    summary:
      fullStudy?.summary ?? preview?.description ?? project?.summary ?? "",
    stack: preview?.stack ?? project?.stack.join(" · "),
    screenshot: screenshot && {
      ...screenshot,
      width: preview?.imageSize[0] ?? 1440,
      height: preview?.imageSize[1] ?? 900,
    },
    challenge: fullStudy?.challenge ?? walkthrough.challenge,
    decisions:
      fullStudy?.decisions ??
      walkthrough.decisions.map(([title, detail]) => ({ title, detail })),
    artifact: fullStudy?.artifact,
    walkthrough,
    builtInDemo:
      preview && "demo" in preview
        ? preview.demo
        : embeddedTools.get(projectSlug),
  };
});

export function getProjectCase(slug: string) {
  return PROJECT_CASES.find((study) => study.slug === slug);
}

export function projectMetadata(
  study: (typeof PROJECT_CASES)[number],
  view: "case study" | "demo",
) {
  const isDemo = view === "demo";
  const url = `/projects/${study.slug}${isDemo ? "/demo" : ""}`;
  const ownPortfolio = study.projectSlug === "akxost";
  const title = ownPortfolio
    ? isDemo
      ? "AKXOST World | Demo"
      : "AKXOST | Interactive Portfolio"
    : isDemo
      ? `${study.name} Demo`
      : study.name;
  const description = !isDemo
    ? study.summary
    : isGameDemo(study.projectSlug)
      ? `Play ${study.name} on the portfolio. ${study.summary}`
      : study.walkthrough.setup;
  const image = study.screenshot;
  const images = image
    ? [
        {
          url: image.src,
          width: image.width,
          height: image.height,
          alt: image.alt,
        },
      ]
    : [
        {
          url: "/opengraph-image",
          width: 1200,
          height: 630,
          alt: "AKXOST",
        },
      ];

  return {
    title: ownPortfolio ? { absolute: title } : title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: "website" as const, images },
    twitter: {
      title,
      description,
      card: "summary_large_image" as const,
      images,
    },
    ...(isDemo ? { robots: { index: false, follow: true } } : {}),
  };
}
