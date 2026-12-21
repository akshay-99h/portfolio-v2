"use client";

import { useSearchParams } from "next/navigation";
import { Header } from "@/components/layout/header";
import { WorldCursor } from "./world-cursor";
import { WorldHero } from "./world-hero";

export function WorldExperience() {
  const query = useSearchParams();
  const origin = query.get("drive");
  return (
    <>
      <WorldCursor />
      <Header immersive embedded={query.get("embed") === "1"} />
      <main>
        <WorldHero
          key={origin}
          drive={origin === "akxost" || origin === "studio"}
        />
      </main>
    </>
  );
}
