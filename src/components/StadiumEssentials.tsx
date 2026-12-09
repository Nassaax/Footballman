import Link from "next/link";
import type { Fact, Stadium } from "@/data/types";
import { formatDate, formatNumber, isVerified } from "@/lib/format";

/**
 * Bloc d'ouverture de la fiche stade : ce qu'il faut savoir avant d'y aller.
 *
 * Raison d'être : la fiche est longue, et le lecteur du samedi matin ne vient
 * pas pour l'histoire du club — il veut savoir quand partir, où descendre et
 * ce qui est fermé. Ces réponses étaient à cinq écrans de défilement.
 *
 * Rien n'est inventé ici : chaque tuile lit un `Fact` existant et renvoie à la
 * section qui le détaille. On affiche `short` quand la rédaction en a écrit une
 * — même information, même source, taillée pour une ligne — et `value` sinon.
 * Une donnée non vérifiée affiche « À confirmer », jamais une approximation.
 */

type Tile = {
  label: string;
  value: string | null;
  hint?: string;
  href: string;
  external?: boolean;
};

/** Forme courte si la rédaction en a prévu une, valeur complète à défaut. */
function glance(fact: Fact<string>): string | null {
  if (!isVerified(fact)) return null;
  return fact.short ?? (fact.value as string);
}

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

/** Source d'une donnée d'identité, en note de bas de ligne. */
function Provenance({ fact }: { fact: Fact<unknown> }) {
  if (!isVerified(fact) || (!fact.source && !fact.lastVerified)) return null;
  return (
    <span className="id-source">
      {fact.source?.url ? (
        <a href={fact.source.url} target="_blank" rel="noopener noreferrer nofollow" className="link-underline">
          {fact.source.label}
        </a>
      ) : (
        fact.source?.label
      )}
      {fact.lastVerified ? ` · vérifié le ${formatDate(fact.lastVerified)}` : null}
    </span>
  );
}

function IdentityValue<T>({
  fact,
  render,
}: {
  fact: Fact<T>;
  render?: (value: T) => string;
}) {
  if (!isVerified(fact)) {
    return <span className="id-value id-tbc">Information à confirmer</span>;
  }
  const raw = fact.value as T;
  return <span className="id-value">{render ? render(raw) : String(raw)}</span>;
}

export function StadiumEssentials({ stadium }: { stadium: Stadium }) {
  const { access, beforeMatch, ticketing } = stadium;

  const consignes = access.matchdayOnly.length;
  const station = glance(access.train.nearestStation);

  const tiles: Tile[] = [
    {
      label: "Quand arriver",
      value: glance(beforeMatch.timing),
      href: "#jour-de-match",
    },
    {
      label: "Gare la plus proche",
      value: station,
      /*
       * Le temps de marche n'a d'intérêt que s'il n'est pas déjà dans la ligne
       * au-dessus : sinon la tuile dit deux fois la même chose.
       */
      hint:
        station && !/min|minute|km|pied/i.test(station) && isVerified(access.train.walk)
          ? (access.train.walk.value as string)
          : undefined,
      href: "#venir",
    },
    {
      label: "Les jours de match",
      value:
        consignes > 0 ? `${consignes} consigne${consignes > 1 ? "s" : ""} à connaître` : null,
      hint: consignes > 0 ? "Fermetures, parkings réservés, horaires" : undefined,
      href: "#venir",
    },
    {
      label: "Billetterie",
      /* Pas le nom court du club ici : « Club » et « Cercle » ne veulent rien
         dire isolés, et le hero nomme déjà l'équipe juste au-dessus. */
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

      <ul className="essentials" data-stagger="">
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
                <a className="essential" href={tile.href} target="_blank" rel="noopener noreferrer">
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

      {/*
        Fiche d'identité : trois cartes à source visible occupaient un écran
        entier pour trois valeurs d'une ligne. Même contenu, mêmes sources,
        en bandeau.
      */}
      <dl className="identity" data-reveal="">
        <div>
          <dt className="essential-label">Capacité</dt>
          <dd>
            <IdentityValue fact={stadium.capacity} render={(n) => `${formatNumber(n)} places`} />
            <Provenance fact={stadium.capacity} />
          </dd>
        </div>

        <div>
          <dt className="essential-label">Ouverture</dt>
          <dd>
            <IdentityValue fact={stadium.openingYear} />
            <Provenance fact={stadium.openingYear} />
          </dd>
        </div>

        <div>
          <dt className="essential-label">Adresse</dt>
          <dd>
            <IdentityValue fact={stadium.address} />
            {/* Une adresse affichée se recopie à la main ; un itinéraire
                s'ouvre. OpenStreetMap par cohérence avec la carte du site :
                pas de clé d'API, pas de traceur tiers. */}
            <a
              className="id-link link-underline"
              href={`https://www.openstreetmap.org/directions?to=${stadium.latitude}%2C${stadium.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Ouvrir l&apos;itinéraire ↗
            </a>
          </dd>
        </div>
      </dl>
    </section>
  );
}
