import type { Metadata } from "next";

import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { CubeMiniGameSection } from "@/components/sections/cube-mini-game-section";

export const metadata: Metadata = {
  title: "Playground",
  description: "Guide the Akxost cube through a short routing puzzle.",
  alternates: { canonical: "/playground" },
};

export default function PlaygroundPage() {
  return (
    <>
      <Header />
      <main className="pb-14">
        <h1 className="sr-only">Playground</h1>
        <CubeMiniGameSection />
      </main>
      <Footer />
    </>
  );
}
