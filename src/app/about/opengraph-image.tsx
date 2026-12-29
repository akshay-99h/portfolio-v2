import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from "@/lib/og";

export const alt = "One team that stays until customers are using it";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function OpengraphImage() {
  return renderOgImage({
    headline: "One team that stays until customers are using it",
    note: "A product studio in New Delhi.",
    shape: "cube",
  });
}
