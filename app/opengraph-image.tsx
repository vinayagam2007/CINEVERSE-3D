import { ImageResponse } from "next/og";

export const alt = "CINEVERSE 3D — step inside the theatre before you book";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background:
            "radial-gradient(120% 140% at 80% 0%, #3a1f12 0%, #0b0b13 48%, #05050a 100%)",
          color: "#f5f2ea",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 18,
              background: "linear-gradient(135deg, #ffc24b, #ff5b3d)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#141007",
              fontSize: 34,
              fontWeight: 900,
            }}
          >
            C
          </div>
          <div style={{ fontSize: 30, letterSpacing: 8, fontWeight: 700 }}>
            CINEVERSE 3D
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 78, fontWeight: 900, lineHeight: 1 }}>
            Step inside the theatre
          </div>
          <div style={{ fontSize: 78, fontWeight: 900, lineHeight: 1, color: "#ffc24b" }}>
            before you book.
          </div>
          <div style={{ fontSize: 30, color: "#a8a6b3", marginTop: 10 }}>
            Live 3D seat maps · IMAX Laser · instant QR tickets
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: 28,
            fontSize: 24,
            color: "#8d8b99",
            letterSpacing: 3,
            textTransform: "uppercase",
          }}
        >
          <span>Anna Nagar</span>
          <span>Velachery</span>
          <span>OMR</span>
        </div>
      </div>
    ),
    size,
  );
}
