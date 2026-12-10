import { PROJECTS } from "./projects";
import { WORK_PREVIEWS } from "./work-catalog";
import { liveWorkSite } from "./work-live-sites";

const projectSlugs = new Set<string>([
  ...PROJECTS.map(({ slug }) => slug),
  ...WORK_PREVIEWS.map(({ slug }) => slug),
]);

/** Hosted sample URLs are set by the portfolio operator after deployment. */
export function hostedWorkPreviews() {
  const configured = process.env.WORK_DEMO_URLS;
  if (!configured) return {};

  const input: unknown = JSON.parse(configured);
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error(
      "WORK_DEMO_URLS must be a JSON object keyed by project slug.",
    );
  }

  const previews: Record<string, string> = {};
  for (const [slug, value] of Object.entries(input)) {
    // Ignore older demo configuration for projects with a live site.
    if (liveWorkSite(slug) || slug === "xpresseato") continue;
    if (!projectSlugs.has(slug) || typeof value !== "string") {
      throw new Error(`Invalid hosted work demo for ${slug}.`);
    }
    const url = new URL(value);
    if (
      url.protocol !== "https:" ||
      !url.hostname.endsWith(".akxost.com") ||
      url.hostname === "www.akxost.com" ||
      url.port ||
      url.username ||
      url.password
    ) {
      throw new Error(
        `The hosted demo for ${slug} requires an HTTPS Akxost subdomain.`,
      );
    }
    previews[slug] = url.href;
  }
  return previews;
}
