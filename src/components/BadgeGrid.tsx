import type { Badge } from "@/lib/passport-core";

/** Badges obtenus en premier, puis les plus proches de l'être. */
export function BadgeGrid({ badges }: { badges: Badge[] }) {
  const sorted = [...badges].sort(
    (a, b) =>
      Number(b.unlocked) - Number(a.unlocked) || b.current / b.target - a.current / a.target,
  );
  return (
    <ul className="badge-grid" data-stagger="">
      {sorted.map((b) => (
        <li key={b.id} className={b.unlocked ? "badge-tile is-on" : "badge-tile"}>
          <span className="badge-medal" aria-hidden="true">{b.unlocked ? "★" : "☆"}</span>
          <div style={{ minWidth: 0 }}>
            <p style={{ fontWeight: 700, fontSize: "0.9375rem" }}>{b.title}</p>
            <p style={{ fontSize: "0.8125rem", color: "var(--color-muted)", marginTop: 2 }}>{b.description}</p>
            {!b.unlocked ? (
              <div className="badge-bar" aria-label={`${b.current} sur ${b.target}`}>
                <span style={{ width: `${(b.current / b.target) * 100}%` }} />
                <em>{b.current} / {b.target}</em>
              </div>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
