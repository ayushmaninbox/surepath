import { ImageResponse } from "next/og";

export const alt = "SurePath: ask for a lower rate now, or fix your credit first?";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const STRIPES = ["#8f2411", "#fc5200", "#ff8b3e", "#ffb224"];

// The preview card shown when someone shares the link.
export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "0 90px",
          background: "#191918",
          color: "#eeeeec",
        }}
      >
        {STRIPES.map((color, i) => (
          <div
            key={color}
            style={{
              position: "absolute",
              left: -200,
              top: -200,
              width: 1340 - i * 22,
              height: 790 - i * 22,
              border: `22px solid ${color}`,
              borderRadius: 160 - i * 22,
            }}
          />
        ))}
        <div style={{ fontSize: 34, color: "#ffb224" }}>SurePath</div>
        <div style={{ fontSize: 68, lineHeight: 1.1, marginTop: 20, maxWidth: 780 }}>
          Ask for a lower home loan rate now, or fix your credit first?
        </div>
      </div>
    ),
    size,
  );
}
