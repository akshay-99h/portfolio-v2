import type { Metadata } from "next";

import { Header } from "@/components/layout/header";
import { WorldCursor } from "@/components/sections/world-cursor";
import { WorldHero } from "@/components/sections/world-hero";

export const metadata: Metadata = {
  title: { absolute: "AKXOST Studio | Software Development" },
  description:
    "AKXOST Studio builds web apps, desktop tools, and data workflows. Explore selected software projects and the studio’s interactive world.",
  alternates: { canonical: "/" },
};

export default function Home() {
  return (
    <div className="min-h-screen" data-portfolio-world>
      <WorldCursor />
      <Header immersive />
      <main>
        <WorldHero />
      </main>
    </div>
  );
}
