import Link from "next/link";

/**
 * Bandeau défilant des enceintes, façon panneau LED de bord de terrain.
 * Deux rangées en sens contraires ; le défilement s'arrête au survol et
 * disparaît sous « réduire les animations » (la liste reste lisible et
 * défilable à la main).
 */
export function Marquee({ items }: { items: { name: string; city: string; slug: string; color: string }[] }) {
  const half = Math.ceil(items.length / 2);
  const rows = [items.slice(0, half), items.slice(half)];
  return (
    <div className="marquee" aria-label="Les enceintes de la saison">
      {rows.map((row, r) => (
        <div key={r} className={r ? "marquee-row is-reverse" : "marquee-row"}>
          {/* Deux copies : quand la première sort, la seconde est exactement à sa place. */}
          {[0, 1].map((copy) => (
            <ul key={copy} className="marquee-track" aria-hidden={copy === 1 ? true : undefined}>
              {row.map((s) => (
                <li key={s.slug}>
                  <Link href={`/stades/${s.slug}`} tabIndex={copy === 1 ? -1 : undefined}>
                    <span className="marquee-dot" style={{ background: s.color }} />
                    <span className="marquee-name">{s.name}</span>
                    <span className="marquee-city">{s.city}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ))}
        </div>
      ))}
    </div>
  );
}
