import { ImageResponse } from "next/og";

export const alt = "AKXOST Security & Cloud Engineering";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        backgroundColor: "#0d1219",
        color: "#f7fcff",
        padding: "66px 76px",
        fontFamily: "sans-serif",
      }}
    >
      <span style={{ color: "#c1eda0", fontSize: 32, fontWeight: 650 }}>
        AKXOST
      </span>
      <span
        style={{
          maxWidth: 950,
          fontSize: 92,
          fontWeight: 730,
          lineHeight: 1.02,
          letterSpacing: "-3px",
        }}
      >
        Security &amp; cloud engineering.
      </span>
      <span style={{ color: "#c6d6e0", fontSize: 28 }}>
        Security, compliance workflows, data safety, and cloud engineering
      </span>
    </div>,
    size,
  );
}
