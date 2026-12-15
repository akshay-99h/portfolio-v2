import type { Metadata, Viewport } from "next";
import { LegacyWorldLink } from "@/components/portfolio/legacy-world-link";
import { PortfolioLanding } from "@/components/portfolio/portfolio-landing";
import { PortfolioShell } from "@/components/portfolio/portfolio-shell";

const title = "AKXOST Studio | Software Engineering";
const description =
  "I build web and mobile applications, internal tools, and backend systems for teams that need software to fit the way they work.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/" },
  openGraph: { title, description, url: "/", type: "website" },
  twitter: { title, description, card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#080b10" };

export default function Home() {
  return (
    <PortfolioShell mode="studio">
      <LegacyWorldLink />
      <PortfolioLanding mode="studio" />
    </PortfolioShell>
  );
}
