import type { Metadata } from "next";

import { Suspense } from "react";
import { WorldExperience } from "@/components/sections/world-experience";

export const metadata: Metadata = {
  title: { absolute: "AKXOST World" },
  description:
    "Scroll through the AKXOST portfolio, then take the wheel, explore the city on foot or sail between islands.",
  alternates: { canonical: "/world" },
};

export default function WorldPage() {
  return (
    <div className="min-h-screen" data-portfolio-world>
      <Suspense fallback={<main className="min-h-svh bg-[#050a10]" />}>
        <WorldExperience />
      </Suspense>
    </div>
  );
}
