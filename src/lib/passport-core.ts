/**
 * Passeport des stades : logique pure, sans navigateur ni React.
 *
 * Le passeport est déclaratif : c'est le supporter qui coche « j'y suis
 * allé ». Nous ne prétendons pas le vérifier, et rien de ce qui est calculé
 * ici n'affirme un fait sur le monde. Les badges ne reposent que sur deux
 * choses : ce que le supporter a déclaré, et nos propres données (région du
 * club hôte, coordonnées des stades). Pas de série à entretenir, pas de
 * compte à rebours, pas de rappel culpabilisant : on récompense des matchs
 * réellement vus, pas du temps passé sur l'écran.
 *
 * Aucune importation de valeur : seulement des types, pour que
 * `scripts/check-passport.mjs` puisse charger ce fichier tel quel avec Node.
 */

export type Region = "Flandre" | "Wallonie" | "Bruxelles";

/** Ce dont le passeport a besoin d'un stade, et rien de plus. */
export interface PassportStadium {
  id: string;
  slug: string;
  name: string;
  city: string;
  region: Region;
  lat: number;
  lon: number;
  /** Club hôte en premier, puis les éventuels colocataires. */
  clubs: { id: string; name: string; color: string }[];
}

export interface VisitRecord {
  /** Date de la première visite déclarée, AAAA-MM-JJ. */
  first: string;
  /** Clubs vus à domicile dans ce stade (utile pour les stades partagés). */
  clubs: string[];
}

export type Visits = Record<string, VisitRecord>;

/* --------------------------------------------------------------- distances */

const EARTH_KM = 6371;

/** Distance orthodromique : à vol d'oiseau, jamais présentée comme un trajet. */
export function haversineKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.sqrt(h));
}

/** La paire la plus éloignée d'un ensemble de stades. */
export function farthestPair(list: PassportStadium[]): { a: PassportStadium; b: PassportStadium; km: number } | null {
  let best: { a: PassportStadium; b: PassportStadium; km: number } | null = null;
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const km = haversineKm(list[i], list[j]);
      if (!best || km > best.km) best = { a: list[i], b: list[j], km };
    }
  }
  return best;
}

/* ------------------------------------------------------------------ rangs */

export interface Rank {
  title: string;
  /** Nombre de stades à partir duquel ce rang est atteint. */
  from: number;
}

/** Rangs calibrés sur 17 enceintes ; recalculés si le nombre change. */
export function ranks(total: number): Rank[] {
  return [
    { title: "Spectateur en devenir", from: 0 },
    { title: "Supporter en route", from: 1 },
    { title: "Habitué des tribunes", from: Math.min(3, total) },
    { title: "Groundhopper", from: Math.min(6, total) },
    { title: "Globe-trotter du plat pays", from: Math.ceil(total * 0.65) },
    { title: "Légende des tribunes", from: total },
  ];
}

export function rankFor(count: number, total: number): { current: Rank; next: Rank | null } {
  const list = ranks(total);
  let current = list[0];
  let next: Rank | null = null;
  for (const r of list) {
    if (count >= r.from) current = r;
    else {
      next = r;
      break;
    }
  }
  return { current, next };
}

/* ----------------------------------------------------------------- badges */

export interface Badge {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  current: number;
  target: number;
}

const REGIONS: Region[] = ["Flandre", "Wallonie", "Bruxelles"];

export function computeBadges(visits: Visits, stadiums: PassportStadium[]): Badge[] {
  const total = stadiums.length;
  const visited = stadiums.filter((s) => visits[s.id]);
  const count = visited.length;
  const half = Math.ceil(total / 2);

  const badges: Badge[] = [
    milestone("premier", "Premier tampon", "Un stade coché. Le passeport est ouvert.", count, 1),
    milestone("cinq", "Cinq enceintes", "Cinq stades différents.", count, 5),
    milestone("mi-parcours", "Mi-parcours", `La moitié des ${total} enceintes de la saison.`, count, half),
    milestone("grand-chelem", "Grand Chelem", `Les ${total} enceintes de Jupiler Pro League.`, count, total),
  ];

  const regionsSeen = new Set(visited.map((s) => s.region));
  badges.push(
    milestone(
      "trois-regions",
      "Flandre, Wallonie, Bruxelles",
      "Au moins un stade dans chacune des trois régions.",
      regionsSeen.size,
      REGIONS.length,
    ),
  );

  for (const region of REGIONS) {
    const inRegion = stadiums.filter((s) => s.region === region);
    if (inRegion.length < 2) continue; // un badge « toute la région » à un seul stade n'a pas de sens
    const seen = inRegion.filter((s) => visits[s.id]).length;
    badges.push(
      milestone(
        `region-${region.toLowerCase()}`,
        region === "Bruxelles" ? "Tout Bruxelles" : `Toute la ${region}`,
        `Les ${inRegion.length} stades de ${region === "Bruxelles" ? "Bruxelles" : `la ${region}`}.`,
        seen,
        inRegion.length,
      ),
    );
  }

  // Stades partagés : avoir vu jouer chacun des clubs qui y reçoit.
  for (const s of stadiums.filter((x) => x.clubs.length > 1)) {
    const seen = s.clubs.filter((c) => visits[s.id]?.clubs.includes(c.id)).length;
    badges.push(
      milestone(
        `partage-${s.id}`,
        `Les deux camps · ${s.city}`,
        `Vu jouer à domicile ${s.clubs.map((c) => c.name).join(" et ")} au ${s.name}.`,
        seen,
        s.clubs.length,
      ),
    );
  }

  // Le grand écart : les deux stades les plus éloignés du championnat.
  const far = farthestPair(stadiums);
  if (far) {
    const seen = [far.a, far.b].filter((s) => visits[s.id]).length;
    badges.push(
      milestone(
        "grand-ecart",
        "Le grand écart",
        `${far.a.city} et ${far.b.city} : les deux enceintes les plus éloignées, ${Math.round(far.km)} km à vol d'oiseau.`,
        seen,
        2,
      ),
    );
  }

  return badges;
}

function milestone(id: string, title: string, description: string, current: number, target: number): Badge {
  return { id, title, description, current: Math.min(current, target), target, unlocked: current >= target };
}

/** Badges débloqués par le passage de `before` à `after`. */
export function newlyUnlocked(before: Visits, after: Visits, stadiums: PassportStadium[]): Badge[] {
  const was = new Set(computeBadges(before, stadiums).filter((b) => b.unlocked).map((b) => b.id));
  return computeBadges(after, stadiums).filter((b) => b.unlocked && !was.has(b.id));
}

/** Le badge verrouillé le plus proche d'être obtenu : ce qui donne envie d'y retourner. */
export function closestBadge(badges: Badge[]): Badge | null {
  const open = badges.filter((b) => !b.unlocked && b.current > 0);
  open.sort((x, y) => x.target - x.current - (y.target - y.current) || y.current / y.target - x.current / x.target);
  return open[0] ?? null;
}

/* ----------------------------------------------------------- statistiques */

export interface PassportStats {
  count: number;
  total: number;
  regions: number;
  /** Plus grande distance entre deux stades tamponnés, à vol d'oiseau. */
  spanKm: number | null;
  spanPair: [string, string] | null;
}

export function computeStats(visits: Visits, stadiums: PassportStadium[]): PassportStats {
  const visited = stadiums.filter((s) => visits[s.id]);
  const far = farthestPair(visited);
  return {
    count: visited.length,
    total: stadiums.length,
    regions: new Set(visited.map((s) => s.region)).size,
    spanKm: far ? Math.round(far.km) : null,
    spanPair: far ? [far.a.city, far.b.city] : null,
  };
}

/**
 * Suggestion du prochain stade : le plus proche d'un stade déjà tamponné.
 * Sans tampon, aucune suggestion — on ne sait pas d'où part le supporter.
 */
export function nextSuggestion(
  visits: Visits,
  stadiums: PassportStadium[],
): { stadium: PassportStadium; from: PassportStadium; km: number } | null {
  const visited = stadiums.filter((s) => visits[s.id]);
  const open = stadiums.filter((s) => !visits[s.id]);
  let best: { stadium: PassportStadium; from: PassportStadium; km: number } | null = null;
  for (const o of open) {
    for (const v of visited) {
      const km = haversineKm(o, v);
      if (!best || km < best.km) best = { stadium: o, from: v, km };
    }
  }
  return best ? { ...best, km: Math.round(best.km) } : null;
}

/* --------------------------------------------------------------- partage */

/**
 * Code de partage : un bit par stade, dans l'ordre alphabétique des
 * identifiants, écrit en base 36. Il ne contient ni nom, ni date, ni rien qui
 * identifie la personne : seulement quels stades sont cochés.
 */
export function encodeVisits(ids: string[], stadiums: PassportStadium[]): string {
  const order = stadiums.map((s) => s.id).sort();
  let n = BigInt(0);
  order.forEach((id, i) => {
    if (ids.includes(id)) n |= BigInt(1) << BigInt(i);
  });
  return n.toString(36);
}

export function decodeVisits(code: string, stadiums: PassportStadium[]): string[] {
  if (!/^[0-9a-z]{1,12}$/.test(code)) return [];
  const order = stadiums.map((s) => s.id).sort();
  let n = BigInt(0);
  for (const ch of code) n = n * BigInt(36) + BigInt(parseInt(ch, 36));
  return order.filter((_, i) => (n >> BigInt(i)) & BigInt(1));
}

/** Rotation stable d'un tampon : chaque stade garde son inclinaison d'une visite à l'autre. */
export function stampTilt(id: string): number {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return ((Math.abs(h) % 15) - 7) * 1; // -7° à +7°
}
