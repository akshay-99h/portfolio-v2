import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from "@/lib/og";

export const alt = "What do you need to get done?";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function OpengraphImage() {
  return renderOgImage({
    headline: "What do you need to get done?",
    note: "Launch it, run it, secure it and grow it with one team.",
    shape: "growth",
  });
}
