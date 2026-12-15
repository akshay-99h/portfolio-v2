import type { Metadata } from "next";
import { PortfolioLanding } from "@/components/portfolio/portfolio-landing";

const title = "Security, Compliance, Data Safety & Cloud Engineering";
const description =
  "AKXOST helps teams design defensible access controls, handle sensitive data carefully, and build cloud systems they can review and operate.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/security" },
  openGraph: { title, description, url: "/security", type: "website" },
  twitter: { title, description, card: "summary_large_image" },
};

export default function SecurityPage() {
  return <PortfolioLanding mode="security" />;
}
