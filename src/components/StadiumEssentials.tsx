import Link from "next/link";
import type { Stadium } from "@/data/types";
import { isVerified } from "@/lib/format";

/**
 * Résumé pratique placé juste sous le hero.
 *
 * Raison d'être : la fiche est longue, et le lecteur du samedi matin ne vient
 * pas pour l'histoire du club — il veut savoir quand partir, où descendre et
 * ce qui est interdit. Ces réponses étaient à cinq écrans de défilement.
 *
 * Rien n'est inventé ici : chaque tuile lit un `Fact` existant et renvoie à la
 * section qui le détaille avec sa source. Une donnée non vérifiée affiche
 * « À confirmer » plutôt qu'une approximation rassurante.
 */

type Tile = {
  label: string;
  value: string | null;
  hint?: string;
  href: string;
  external?: boolean;
};

function Arrow() {
  return (
    <svg
      className="essential-arrow"
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h13M12 5l7 7-7 7" />
    </svg>
  );
}

export function StadiumEssentials({ stadium }: { stadium: Stadium }) {
  const { access, beforeMatch, ticketing } = stadium;

  const consignes = access.matchdayOnly.length;
  const station = isVerified(access.train.nearestStation)
    ? (access.train.nearestStation.value as string)
    : null;

  const tiles: Tile[] = [
    {
      label: "Quand arriver",
      value: isVerified(beforeMatch.timing) ? (beforeMatch.timing.value as string) : null,
      href: "#jour-de-match",
    },
    {
      label: "Gare la plus proche",
      value: station,
      /*
       * Certaines fiches donnent un nom de gare court, d'autres une phrase qui
       * mentionne déjà le temps de marche. Dans le second cas, répéter ce temps
       * en dessous ne fait que dire deux fois la même chose.
       */
      hint:
        station && station.length < 60 && isVerified(access.train.walk)
          ? (access.train.walk.value as string)
          : undefined,
      href: "#venir",
    },
    {
      label: "Les jours de match",
      value:
        consignes > 0
          ? `${consignes} consigne${consignes > 1 ? "s" : ""} à connaître`
          : null,
      hint: consignes > 0 ? "Fermetures, parkings réservés, horaires" : undefined,
      href: "#venir",
    },
    {
      label: "Billetterie",
      value: ticketing.officialUrl ? "Billetterie officielle du club" : null,
      hint: ticketing.officialUrl ? "La seule source fiable pour les tarifs" : undefined,
      href: ticketing.officialUrl ?? "#billetterie",
      external: Boolean(ticketing.officialUrl),
    },
  ];

  return (
    <section className="shell" aria-labelledby="essentiel" style={{ paddingBlock: "2rem" }}>
      <h2 id="essentiel" className="eyebrow" style={{ marginBottom: "0.875rem" }}>
        L&apos;essentiel avant d&apos;y aller
      </h2>

      <ul className="essentials">
        {tiles.map((tile) => {
          const body = (
            <>
              <span className="essential-label">{tile.label}</span>
              {tile.value ? (
                <span className="essential-value">{tile.value}</span>
              ) : (
                <span className="essential-value essential-tbc">À confirmer</span>
              )}
              {tile.hint ? <span className="essential-hint">{tile.hint}</span> : null}
              <Arrow />
            </>
          );

          return (
            <li key={tile.label}>
              {tile.external ? (
                <a
                  className="essential"
                  href={tile.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {body}
                </a>
              ) : (
                <Link className="essential" href={tile.href}>
                  {body}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
