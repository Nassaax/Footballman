import type { Metadata } from "next";
import Link from "next/link";
import { getPassportStadiums } from "@/lib/content";
import { decodeVisits, rankFor, stampTilt } from "@/lib/passport-core";
import { Stamp } from "@/components/Stamp";

/**
 * Passeport partagé, en lecture seule. Le code ne porte que la liste des
 * stades cochés : ni nom, ni date. On l'affiche donc sans dates, et l'on
 * renvoie vers le sien.
 */

function read(code: string) {
  const all = getPassportStadiums();
  const ids = new Set(decodeVisits(code, all));
  const count = all.filter((s) => ids.has(s.id)).length;
  return { all, ids, count, rank: rankFor(count, all.length).current.title };
}

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params;
  const { all, count, rank } = read(code);
  const title = `${count} stade${count > 1 ? "s" : ""} sur ${all.length} — ${rank}`;
  return {
    title,
    description: "Un passeport des stades de Jupiler Pro League. Et vous, combien en avez-vous fait ?",
    robots: { index: false, follow: true },
    openGraph: { title, description: "Et vous, combien en avez-vous fait ?" },
  };
}

export default async function SharedPassportPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const { all, ids, count, rank } = read(code);

  return (
    <section className="shell" style={{ paddingTop: "4rem", paddingBottom: "5rem" }}>
      <p className="eyebrow">Passeport partagé</p>
      <h1 className="display" style={{ fontSize: "clamp(2.25rem, 8vw, 4rem)", marginTop: "0.75rem" }}>
        {count} <span style={{ color: "var(--color-muted)" }}>/ {all.length}</span>
      </h1>
      <p className="lede" style={{ marginTop: "0.75rem" }}>
        {rank}. Et vous, combien de stades de Jupiler Pro League avez-vous faits ?
      </p>
      <Link href="/passeport" className="btn btn-primary" style={{ marginTop: "1.5rem" }}>
        Remplir mon passeport
      </Link>

      <ul className="stamp-grid" style={{ marginTop: "3rem" }}>
        {all.map((s) => {
          const on = ids.has(s.id);
          return (
            <li key={s.id} className={on ? "stamp-tile is-on" : "stamp-tile"}>
              <Link href={`/stades/${s.slug}`} className="stamp-link" aria-label={`${s.name}, ${s.city}`}>
                <Stamp name={s.name} city={s.city} color={s.clubs[0].color} size={132} tilt={on ? stampTilt(s.id) : 0} muted={!on} />
              </Link>
              <p className="stamp-caption">{s.city}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
