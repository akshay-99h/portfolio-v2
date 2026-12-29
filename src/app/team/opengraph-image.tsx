import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from "@/lib/og";

export const alt = "All the expertise your product needs";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function OpengraphImage() {
  return renderOgImage({
    headline: "All the expertise your product needs",
    note: "One team for design, engineering, security and growth.",
    shape: "cube",
  });
}
