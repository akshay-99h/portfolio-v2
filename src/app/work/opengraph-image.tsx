import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from "@/lib/og";

export const alt = "Products you can open right now";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function OpengraphImage() {
  return renderOgImage({
    headline: "Products you can open right now",
    note: "See what we built, why, and try it yourself.",
    shape: "screens",
  });
}
