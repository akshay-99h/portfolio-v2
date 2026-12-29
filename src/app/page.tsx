import type { Metadata, Viewport } from "next";
import { LegacyWorldLink } from "@/components/portfolio/legacy-world-link";
import { StudioLanding } from "@/components/studio/landing";
import { SITE_DESCRIPTION, SITE_TITLE } from "@/lib/seo";

const title = SITE_TITLE;
const description = SITE_DESCRIPTION;

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/" },
  openGraph: { title, description, url: "/", type: "website" },
  twitter: { title, description, card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#080d24" };

export default function Home() {
  return (
    <>
      <LegacyWorldLink />
      <StudioLanding />
    </>
  );
}
