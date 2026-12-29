import { ImageResponse } from "next/og";
import { SHAPES, type ShapeName } from "@/components/studio/line-shapes";

/** Share images: the night horizon with the line drawing a shape on it. */
export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";

const FONT_CSS =
  "https://fonts.googleapis.com/css2?family=Host+Grotesk:wght@600";

/** The site's typeface. Without it, the image falls back to a plain one. */
async function loadFont() {
  try {
    const css = await fetch(FONT_CSS).then((response) => response.text());
    const url = css.match(/src: url\((.+?)\) format\('truetype'\)/)?.[1];
    if (!url) return undefined;
    const data = await fetch(url).then((response) => response.arrayBuffer());
    return [{ name: "Host Grotesk", data, weight: 600 as const }];
  } catch {
    return undefined;
  }
}

function Shape({ name, size }: { name: ShapeName; size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      {SHAPES[name].map((d) => (
        <path
          key={d}
          d={d}
          fill="none"
          stroke={size > 300 ? "#ff8757" : "#fff1e8"}
          strokeWidth={size > 300 ? 0.9 : 1.9}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}

type ShareImage = {
  headline: string;
  note?: string;
  /** One shape beside the headline, or the whole story in a row below it. */
  shape: ShapeName | readonly ShapeName[];
};

export async function renderOgImage({ headline, note, shape }: ShareImage) {
  const story = typeof shape === "string" ? null : shape;
  const size = story ? 68 : headline.length > 44 ? 62 : 80;
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: "#080d24",
        color: "#fff",
        padding: "52px 68px",
        fontFamily: "Host Grotesk",
        position: "relative",
      }}
    >
      <svg
        width="1200"
        height="630"
        viewBox="0 0 1200 630"
        aria-hidden="true"
        style={{ position: "absolute", left: 0, top: 0 }}
      >
        <defs>
          <radialGradient id="blue" cx="0.5" cy="1" r="0.75">
            <stop offset="0" stopColor="#3a4df0" />
            <stop offset="0.45" stopColor="#1c2a86" />
            <stop offset="1" stopColor="#080d24" />
          </radialGradient>
          <radialGradient
            id="edge"
            cx="600"
            cy="2540"
            r="2060"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0.965" stopColor="#ffcba8" />
            <stop offset="0.975" stopColor="#ff8757" stopOpacity="0.62" />
            <stop offset="1" stopColor="#ff8757" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1200" height="630" fill="url(#blue)" />
        <circle cx="600" cy="2540" r="2060" fill="url(#edge)" />
        <circle cx="600" cy="2540" r="1988" fill="#060a1c" />
      </svg>

      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <svg width="42" height="42" viewBox="0 2 24 24" aria-hidden="true">
          <path d="M12 2 22 8 12 14 2 8Z" fill="#ff8757" />
          <path d="M2 8 12 14v12L2 20Z" fill="#ba6549" />
          <path d="M22 8 12 14v12l10-6Z" fill="#77443b" />
        </svg>
        <span style={{ fontSize: 34, letterSpacing: "-0.01em" }}>AKXOST</span>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          marginTop: story ? 40 : 64,
          width: story ? 1064 : 690,
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: size,
            letterSpacing: "-0.03em",
            lineHeight: 1.04,
          }}
        >
          {headline}
        </div>
        {note ? (
          <div
            style={{
              display: "flex",
              marginTop: 22,
              fontSize: 29,
              lineHeight: 1.35,
              color: "#d5dcfb",
            }}
          >
            {note}
          </div>
        ) : null}
      </div>

      {story ? (
        <div
          style={{
            position: "absolute",
            left: 68,
            bottom: 92,
            width: 1064,
            display: "flex",
            justifyContent: "space-between",
          }}
        >
          {story.map((name) => (
            <Shape key={name} name={name} size={204} />
          ))}
        </div>
      ) : (
        <div
          style={{ position: "absolute", right: 48, top: 92, display: "flex" }}
        >
          <Shape name={shape as ShapeName} size={400} />
        </div>
      )}
    </div>,
    { ...OG_SIZE, fonts: await loadFont() },
  );
}
