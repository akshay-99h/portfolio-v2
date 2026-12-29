import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from "@/lib/og";

export const alt = "Work by AKXOST";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function OpengraphImage() {
  return renderOgImage({
    sheet: "Sheet 03 / Work",
    eyebrow: "Featured work",
    headline: "Selected products by AKXOST.",
    note: "Read the case studies and try the interactive demos.",
  });
}
