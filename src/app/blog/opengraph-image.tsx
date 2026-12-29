import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from "@/lib/og";

export const alt = "Notes from building products";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function OpengraphImage() {
  return renderOgImage({
    headline: "Notes from building products",
    note: "Decisions, fixes and lessons from real launches.",
    shape: "bulb",
  });
}
