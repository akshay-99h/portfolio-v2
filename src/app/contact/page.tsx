import type { Viewport } from "next";

import { Contact } from "@/components/studio/contact";
import { StudioPage } from "@/components/studio/studio-page";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Start a project | AKXOST",
  description:
    "Tell AKXOST what you want to launch. A few rough sentences are enough, and we reply within two working days.",
  path: "/contact",
});

export const viewport: Viewport = { themeColor: "#080d24" };

export default function ContactPage() {
  return (
    <StudioPage>
      <Contact />
    </StudioPage>
  );
}
