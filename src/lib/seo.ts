export const SITE_URL = "https://www.akxost.com";

export const SITE_NAME = "Akxost";

export const SITE_TITLE = "AKXOST | Product studio for founders";

export const SITE_DESCRIPTION =
  "AKXOST designs, builds, secures and launches products for founders. One team, from the first idea to the first customers.";

/** Absolute URL for a path, for canonical/OG/JSON-LD use. */
export function absoluteUrl(path = "/") {
  return new URL(path, SITE_URL).toString();
}
