import type { Metadata } from "next";

import { Suspense } from "react";
import { WorldExperience } from "@/components/sections/world-experience";

export const metadata: Metadata = {
  title: { absolute: "AKXOST World" },
  description:
    "Explore AKXOST World by car, race a rival or follow the guided tour.",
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
