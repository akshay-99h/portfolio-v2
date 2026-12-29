import type { Viewport } from "next";

import { About } from "@/components/studio/about";
import { StudioPage } from "@/components/studio/studio-page";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "About our product studio | AKXOST",
  description:
    "AKXOST is a product studio in New Delhi. One team designs, builds, secures and launches your product, and stays until customers are using it.",
  path: "/about",
});

export const viewport: Viewport = { themeColor: "#080d24" };

export default function AboutPage() {
  return (
    <StudioPage>
      <About />
    </StudioPage>
  );
}
