import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from "@/lib/og";

export const alt = "What we usually build";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function OpengraphImage() {
  return renderOgImage({
    headline: "What we usually build",
    note: "Customer products, internal tools and the systems behind them.",
    shape: "cube",
  });
}
