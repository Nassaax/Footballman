"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { passportStore, today, usePassport } from "@/lib/passport";
import {
  type PassportStadium,
  type Visits,
  computeBadges,
  computeStats,
  encodeVisits,
  nextSuggestion,
  rankFor,
  stampTilt,
} from "@/lib/passport-core";
import { nextGoal } from "@/lib/passport-actions";
import { track } from "@/lib/analytics";
import { Stamp } from "./Stamp";
import { ProgressRing } from "./ProgressRing";
import { BadgeGrid } from "./BadgeGrid";

export function PassportView({ all }: { all: PassportStadium[] }) {
  const { visits, ready } = usePassport();

  if (!ready) {
    return <div className="passport-skeleton" aria-busy="true" aria-label="Chargement du passeport" />;
  }

  const stats = computeStats(visits, all);
  const { current } = rankFor(stats.count, stats.total);
  const badges = computeBadges(visits, all);
  const suggestion = nextSuggestion(visits, all);
  const goal = nextGoal(stats.count, all, visits);

  return (
    <div style={{ display: "grid", gap: "3rem" }}>
      {/* ------------------------------------------------------ en-tête */}
      <div className="passport-head">
        <ProgressRing value={stats.count} total={stats.total} size={176} />
        <div>
          <p className="eyebrow">Votre rang</p>
          <h2 className="display" style={{ fontSize: "clamp(1.75rem, 5vw, 2.5rem)", marginTop: "0.4rem" }}>
            {current.title}
          </h2>
          {goal ? <p style={{ marginTop: "0.5rem", color: "var(--color-muted)" }}>{goal}</p> : null}

          <dl className="passport-stats">
            <div>
              <dt>Régions</dt>
              <dd>{stats.regions}<span> / 3</span></dd>
            </div>
            <div>
              <dt>Badges</dt>
              <dd>{badges.filter((b) => b.unlocked).length}<span> / {badges.length}</span></dd>
            </div>
            <div>
              <dt>Rayon parcouru</dt>
              <dd>
                {stats.spanKm !== null ? stats.spanKm : "—"}
                <span> km</span>
              </dd>
            </div>
          </dl>
          {stats.spanPair ? (
            <p style={{ fontSize: "0.75rem", color: "var(--color-muted)", marginTop: "0.5rem" }}>
              De {stats.spanPair[0]} à {stats.spanPair[1]}, à vol d'oiseau.
            </p>
          ) : null}

          {stats.count > 0 ? <ShareButtons visits={visits} all={all} count={stats.count} /> : null}
        </div>
      </div>

      {/* ------------------------------------------------- prochain stade */}
      {suggestion ? (
        <Link href={`/stades/${suggestion.stadium.slug}`} className="card next-card">
          <div style={{ flexShrink: 0 }}>
            <Stamp name={suggestion.stadium.name} city={suggestion.stadium.city} color={suggestion.stadium.clubs[0].color} size={84} muted />
          </div>
          <div>
            <p className="eyebrow">Prochain tampon à portée</p>
            <p className="display" style={{ fontSize: "1.375rem", marginTop: "0.35rem" }}>{suggestion.stadium.name}</p>
            <p style={{ color: "var(--color-muted)", fontSize: "0.9375rem", marginTop: 2 }}>
              {suggestion.stadium.city} · à {suggestion.km} km de {suggestion.from.city}, à vol d'oiseau
            </p>
          </div>
          <span className="essential-arrow" aria-hidden="true">→</span>
        </Link>
      ) : stats.count === 0 ? (
        <div className="card" style={{ padding: "1.5rem" }}>
          <p style={{ fontWeight: 600 }}>Votre passeport est vierge.</p>
          <p style={{ color: "var(--color-muted)", fontSize: "0.9375rem", marginTop: 4 }}>
            Touchez un tampon ci-dessous pour ouvrir la fiche d'un stade où vous êtes allé, puis « J'y suis allé ».
          </p>
        </div>
      ) : null}

      {/* -------------------------------------------------------- tampons */}
      <section aria-labelledby="tampons">
        <h2 id="tampons" className="eyebrow">Les {stats.total} tampons</h2>
        <ul className="stamp-grid" data-stagger="scale">
          {all.map((s) => (
            <StampTile key={s.id} stadium={s} visits={visits} />
          ))}
        </ul>
      </section>

      {/* --------------------------------------------------------- badges */}
      <section aria-labelledby="badges">
        <h2 id="badges" className="eyebrow">Badges</h2>
        <BadgeGrid badges={badges} />
      </section>

      <p style={{ fontSize: "0.8125rem", color: "var(--color-muted)" }}>
        Votre passeport reste sur cet appareil : pas de compte, pas de serveur. Le lien de partage ne contient que la
        liste des stades cochés.{" "}
        {stats.count > 0 ? (
          <button
            type="button"
            className="link-button"
            onClick={() => {
              if (window.confirm("Effacer tous vos tampons ? Cette action est définitive.")) passportStore.clear();
            }}
          >
            Effacer mon passeport
          </button>
        ) : null}
      </p>
    </div>
  );
}

function StampTile({ stadium, visits }: { stadium: PassportStadium; visits: Visits }) {
  const visit = visits[stadium.id];
  const club = stadium.clubs.find((c) => visit?.clubs.includes(c.id)) ?? stadium.clubs[0];
  return (
    <li className={visit ? "stamp-tile is-on" : "stamp-tile"}>
      <Link href={`/stades/${stadium.slug}`} className="stamp-link" aria-label={`${stadium.name}, ${stadium.city}`}>
        <Stamp
          name={stadium.name}
          city={stadium.city}
          date={visit?.first}
          color={club.color}
          size={132}
          tilt={visit ? stampTilt(stadium.id) : 0}
          muted={!visit}
        />
      </Link>
      <p className="stamp-caption">{stadium.city}</p>
      {visit ? (
        <label className="stamp-date">
          <span className="sr-only">Date de la visite au {stadium.name}</span>
          <input
            type="date"
            value={visit.first}
            max={today()}
            onChange={(e) => passportStore.setDate(stadium.id, e.target.value)}
          />
        </label>
      ) : (
        <p className="stamp-caption" style={{ opacity: 0.7 }}>À tamponner</p>
      )}
    </li>
  );
}

function ShareButtons({ visits, all, count }: { visits: Visits; all: PassportStadium[]; count: number }) {
  const [url, setUrl] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setUrl(`${window.location.origin}/passeport/p/${encodeVisits(Object.keys(visits), all)}`);
  }, [visits, all]);

  const text = `J'ai tamponné ${count} stade${count > 1 ? "s" : ""} sur ${all.length} en Jupiler Pro League. Et toi ?`;

  const share = async () => {
    track("passport_share", { network: "native", count });
    if (navigator.share) {
      try {
        await navigator.share({ title: "Mon passeport des stades", text, url });
        return;
      } catch {
        return; // partage annulé
      }
    }
    await copy();
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      setCopied(true);
      track("passport_share", { network: "copy", count });
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* presse-papiers indisponible */
    }
  };

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginTop: "1.25rem" }}>
      <button type="button" className="btn btn-primary" onClick={share} disabled={!url}>
        Partager mon passeport
      </button>
      <a
        className="btn btn-ghost"
        href={`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => track("passport_share", { network: "whatsapp", count })}
      >
        WhatsApp
      </a>
      <button type="button" className="btn btn-ghost" onClick={copy} disabled={!url}>
        {copied ? "Lien copié" : "Copier le lien"}
      </button>
    </div>
  );
}
