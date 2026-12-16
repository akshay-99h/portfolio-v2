"use client";

import { useSearchParams } from "next/navigation";
import { Header } from "@/components/layout/header";
import { WorldCursor } from "./world-cursor";
import { WorldHero } from "./world-hero";

export function WorldExperience() {
  const origin = useSearchParams().get("drive");
  return (
    <>
      <WorldCursor />
      <Header immersive home={origin === "security" ? "/security" : "/"} />
      <main>
        <WorldHero
          key={origin}
          drive={
            origin === "akxost" || origin === "studio" || origin === "security"
          }
        />
      </main>
    </>
  );
}
