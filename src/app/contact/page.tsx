import type { Metadata, Viewport } from "next";

import { PortfolioShell } from "@/components/portfolio/portfolio-shell";
import { ContactSection } from "@/components/sections/contact";

const DESCRIPTION =
  "Get in touch about web and mobile applications, internal tools, and backend systems.";

export const metadata: Metadata = {
  title: "Contact",
  description: DESCRIPTION,
  alternates: { canonical: "/contact" },
  openGraph: {
    title: "Collaborate — Akxost",
    description: DESCRIPTION,
    url: "/contact",
  },
};

export const viewport: Viewport = { themeColor: "#080b10" };

export default function ContactPage() {
  return (
    <PortfolioShell mode="studio">
      <ContactSection portfolio />
    </PortfolioShell>
  );
}
