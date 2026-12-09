import { ImageResponse } from "next/og";
import { getPassportStadiums } from "@/lib/content";
import { decodeVisits, rankFor } from "@/lib/passport-core";
import { site } from "@/lib/site";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Passeport des stades Stadia Belgica";

/** Carte de partage : le score en grand, et un tampon par stade. */
export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const all = getPassportStadiums();
  const ids = new Set(decodeVisits(code, all));
  const count = all.filter((s) => ids.has(s.id)).length;
  const rank = rankFor(count, all.length).current.title;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 64,
          background: "#0c0e10",
          color: "#f1eee8",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24, letterSpacing: 5, textTransform: "uppercase", opacity: 0.75 }}>
          <span>Passeport des stades</span>
          <span>Jupiler Pro League {site.season}</span>
        </div>

        <div style={{ display: "flex", alignItems: "flex-end", gap: 28 }}>
          <div style={{ fontSize: 200, fontWeight: 800, lineHeight: 0.85, letterSpacing: -8, display: "flex" }}>{count}</div>
          <div style={{ display: "flex", flexDirection: "column", paddingBottom: 12 }}>
            <div style={{ fontSize: 56, fontWeight: 800, color: "#9aa0a6", display: "flex" }}>/ {all.length}</div>
            <div style={{ fontSize: 34, fontWeight: 700, color: "#e0703f", display: "flex" }}>{rank}</div>
          </div>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
          {all.map((s) => {
            const on = ids.has(s.id);
            return (
              <div
                key={s.id}
                style={{
                  width: 54,
                  height: 54,
                  borderRadius: 54,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 15,
                  fontWeight: 800,
                  border: on ? `4px solid ${s.clubs[0].color}` : "2px dashed #3a4046",
                  background: on ? s.clubs[0].color : "transparent",
                  color: on ? "#fff" : "#5b6269",
                }}
              />
            );
          })}
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26 }}>
          <span style={{ opacity: 0.8 }}>Et toi, combien de stades ?</span>
          <span style={{ fontWeight: 800 }}>{site.name}</span>
        </div>
      </div>
    ),
    size,
  );
}
