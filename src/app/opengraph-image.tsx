import { ImageResponse } from "next/og";

// The preview picture shown when the site's link is shared on LinkedIn, WhatsApp and elsewhere.
export const alt = "Harbour Café: a demo café ordering site by Brian Dela Dogbe";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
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
          background: "#0f3d4c",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <div style={{ display: "flex", position: "relative", width: 96, height: 96, borderRadius: 24, background: "#0a2c38" }}>
            <div style={{ position: "absolute", left: 24, top: 22, width: 12, height: 52, borderRadius: 4, background: "#ffffff" }} />
            <div style={{ position: "absolute", left: 60, top: 22, width: 12, height: 52, borderRadius: 4, background: "#ffffff" }} />
            <div style={{ position: "absolute", left: 22, top: 42, width: 52, height: 12, borderRadius: 4, background: "#f4b41a" }} />
          </div>
          <div style={{ display: "flex", fontSize: 72, fontWeight: 800 }}>Harbour Café</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ display: "flex", fontSize: 44, lineHeight: 1.25, maxWidth: 950 }}>
            Live menu and stock, a bag on your phone, and a checkout where the database sets every price.
          </div>
          <div style={{ display: "flex", fontSize: 30, color: "#f4b41a" }}>Demo by Brian Dela Dogbe · Next.js + Supabase</div>
        </div>
      </div>
    ),
    size,
  );
}
