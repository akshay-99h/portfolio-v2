/**
 * Public project sites verified to serve the named app. A canonical in an
 * app's source can be a planned domain and is not enough to add a site here.
 */
const liveSites: Readonly<Record<string, string>> = {
  carpool: "https://carpool.akxost.com/",
  flair: "https://flair.akxost.com/",
  "frost-runner": "https://frost-runner.akxost.com/",
  "garima-setu": "https://www.garimasetu.org/",
  relume: "https://relume.akxost.com/",
  roamline: "https://roamline.akxost.com/",
  verve: "https://verve.akxost.com/",
  voxa: "https://voxa.akxost.com/",
  "zen-imf": "https://zenimf.akxost.com/",
};

export function liveWorkSite(slug: string) {
  return Object.hasOwn(liveSites, slug) ? liveSites[slug] : undefined;
}
