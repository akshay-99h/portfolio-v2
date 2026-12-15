import type { Metadata } from "next";

import { Header } from "@/components/layout/header";
import { WorldCursor } from "@/components/sections/world-cursor";
import { WorldHero } from "@/components/sections/world-hero";

export const metadata: Metadata = {
  title: { absolute: "AKXOST Studio World" },
  description: "Drive through the interactive AKXOST Studio World.",
  alternates: { canonical: "/world" },
};

export default function WorldPage() {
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
