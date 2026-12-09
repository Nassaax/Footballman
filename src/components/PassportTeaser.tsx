"use client";

import Link from "next/link";
import { usePassport } from "@/lib/passport";
import { type PassportStadium, computeStats, nextSuggestion, rankFor } from "@/lib/passport-core";
import { nextGoal } from "@/lib/passport-actions";
import { ProgressRing } from "./ProgressRing";

/** Bandeau d'accueil : où en est le passeport, et quel stade vient ensuite. */
export function PassportTeaser({ all }: { all: PassportStadium[] }) {
  const { visits, ready } = usePassport();
  const stats = computeStats(visits, all);
  const started = ready && stats.count > 0;
  const suggestion = started ? nextSuggestion(visits, all) : null;

  return (
    <div className="passport-teaser">
      <ProgressRing value={ready ? stats.count : 0} total={all.length} size={116} />
      <div>
        <p className="eyebrow">Passeport des stades</p>
        <p className="display" style={{ fontSize: "clamp(1.5rem, 4.5vw, 2.1rem)", marginTop: "0.4rem" }}>
          {started ? rankFor(stats.count, stats.total).current.title : "Combien de stades avez-vous faits ?"}
        </p>
        <p style={{ color: "var(--color-muted)", marginTop: "0.5rem", maxWidth: "52ch" }}>
          {started
            ? suggestion
              ? `${nextGoal(stats.count, all, visits) ?? ""} Le plus proche : ${suggestion.stadium.name}, à ${suggestion.km} km de ${suggestion.from.city}.`
              : nextGoal(stats.count, all, visits)
            : "Tamponnez chaque enceinte où vous avez vu un match, débloquez des badges et défiez vos potes : qui a fait le plus de stades ?"}
        </p>
        <Link href="/passeport" className="btn btn-primary" style={{ marginTop: "1.25rem" }}>
          {started ? "Mon passeport" : "Ouvrir mon passeport"}
        </Link>
      </div>
    </div>
  );
}
