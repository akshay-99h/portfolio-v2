import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from "@/lib/og";
import { SITE_TITLE } from "@/lib/seo";

export const alt = SITE_TITLE;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function OpengraphImage() {
  return renderOgImage({
    headline: "From first idea to first customers",
    note: "One team that designs, builds, secures and launches your product.",
    shape: ["bulb", "cube", "screens", "receipt", "review"],
  });
}
