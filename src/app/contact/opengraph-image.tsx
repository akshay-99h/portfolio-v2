import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from "@/lib/og";

export const alt = "Tell us what you want to launch";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function OpengraphImage() {
  return renderOgImage({
    headline: "Tell us what you want to launch",
    note: "A few rough sentences are enough. We reply within two working days.",
    shape: "message",
  });
}
