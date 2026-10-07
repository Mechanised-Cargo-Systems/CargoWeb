import { ImageResponse } from "next/og";
import { company } from "@/content/site";

const size = { width: 1200, height: 630 };

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const title = (searchParams.get("title") || company.name).slice(0, 120);
  const tag = searchParams.get("tag")?.slice(0, 40);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
          background: "#C8231A",
          backgroundImage:
            "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.35) 1.5px, transparent 0)",
          backgroundSize: "32px 32px",
          color: "#fff",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              width: 64,
              height: 64,
              borderRadius: 21,
              background: "rgba(255,255,255,0.16)",
            }}
          >
            <div style={{ width: 7, height: 32, borderRadius: 3.5, background: "#fff" }} />
            <div style={{ width: 7, height: 32, borderRadius: 3.5, background: "#fff" }} />
            <div style={{ width: 7, height: 32, borderRadius: 3.5, background: "#fff" }} />
          </div>
          {tag && (
            <div style={{ display: "flex", fontSize: 22, fontWeight: 700, letterSpacing: 6, opacity: 0.85 }}>
              {tag}
            </div>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 22, maxWidth: 1000 }}>
          <div style={{ display: "flex", fontSize: 62, fontWeight: 800, lineHeight: 1.08, letterSpacing: -1 }}>
            {title}
          </div>
          <div style={{ display: "flex", fontSize: 26, opacity: 0.85 }}>
            {company.name} · Dar es Salaam, Tanzania
          </div>
        </div>
      </div>
    ),
    size,
  );
}
