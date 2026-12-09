"use client";

import { track } from "./analytics";
import { celebrate } from "./celebrate";
import { passportStore } from "./passport";
import {
  type PassportStadium,
  closestBadge,
  computeBadges,
  computeStats,
  newlyUnlocked,
  rankFor,
} from "./passport-core";

/** La phrase qui donne envie du prochain stade : un palier, en chiffres. */
export function nextGoal(count: number, all: PassportStadium[], visits = passportStore.get()): string | null {
  const { next } = rankFor(count, all.length);
  if (next) {
    const left = next.from - count;
    return `Plus que ${left} stade${left > 1 ? "s" : ""} pour devenir « ${next.title} ».`;
  }
  const b = closestBadge(computeBadges(visits, all));
  return b ? `${b.title} : ${b.current} sur ${b.target}.` : null;
}

/**
 * Tamponne un stade et, si cela compte — premier passage ou badge obtenu —,
 * déclenche la célébration. Revoir le même club au même stade ne la rejoue
 * pas : la récompense suit ce qui est nouveau, pas le geste.
 */
export function stampStadium(stadium: PassportStadium, all: PassportStadium[], clubId?: string) {
  const before = passportStore.get();
  passportStore.stamp(stadium.id, clubId);
  const after = passportStore.get();

  const unlocked = newlyUnlocked(before, after, all);
  const firstTime = !before[stadium.id];
  unlocked.forEach((b) => track("badge_unlock", { id: b.id }));
  track("passport_stamp", { id: stadium.id, first: firstTime });

  if (!firstTime && unlocked.length === 0) return;

  const stats = computeStats(after, all);
  const club = stadium.clubs.find((c) => c.id === clubId) ?? stadium.clubs[0];
  celebrate({
    stadiumName: stadium.name,
    city: stadium.city,
    date: after[stadium.id].first,
    colors: [club.color, ...stadium.clubs.filter((c) => c.id !== club.id).map((c) => c.color)],
    count: stats.count,
    total: stats.total,
    rank: rankFor(stats.count, stats.total).current.title,
    unlocked,
    next: nextGoal(stats.count, all, after),
  });
}
