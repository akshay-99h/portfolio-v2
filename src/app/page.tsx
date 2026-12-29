import type { Viewport } from "next";
import { LegacyWorldLink } from "@/components/portfolio/legacy-world-link";
import { StudioLanding } from "@/components/studio/landing";
import { pageMetadata, SITE_DESCRIPTION, SITE_TITLE } from "@/lib/seo";

export const metadata = pageMetadata({
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  path: "/",
});

export const viewport: Viewport = { themeColor: "#080d24" };

export default function Home() {
  return (
    <>
      <LegacyWorldLink />
      <StudioLanding />
    </>
  );
}
