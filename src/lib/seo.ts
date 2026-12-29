import type { Metadata } from "next";

export const SITE_URL = "https://akxost.com";

/** The interactive demos are a separate project with its own site. */
export const DEMOS_URL = "https://demos.akxost.com";

export const SITE_NAME = "AKXOST";

export const SITE_TITLE = "AKXOST | Product studio for founders";

export const SITE_DESCRIPTION =
  "AKXOST designs, builds, secures and launches products for founders. One team, from the first idea to the first customers.";

/** Absolute URL for a path, for canonical/OG/JSON-LD use. */
export function absoluteUrl(path = "/") {
  return new URL(path, SITE_URL).toString();
}

/** Title, description and sharing details for one page. */
export function pageMetadata({
  title,
  description,
  path,
}: {
  title: string;
  description: string;
  path: string;
}): Metadata {
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: "en_US",
      title,
      description,
      url: path,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}
