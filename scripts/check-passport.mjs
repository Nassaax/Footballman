/**
 * Contrôle de la logique du passeport des stades.
 *
 *   node scripts/check-passport.mjs   (lancé par `npm test`, donc par le build)
 *
 * Le passeport fait des promesses chiffrées au supporter — « plus que 2 stades »,
 * « 178 km à vol d'oiseau » — et un lien de partage qui doit rouvrir le même
 * tableau chez un ami. Ce sont ces promesses que l'on vérifie, sur les vraies
 * données du site.
 */
import { registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith(".") && !/\.[a-z]+$/i.test(specifier)) {
      const guess = new URL(specifier + ".ts", context.parentURL);
      if (existsSync(fileURLToPath(guess))) return nextResolve(specifier + ".ts", context);
    }
    return nextResolve(specifier, context);
  },
});

const { stadiums } = await import("../src/data/stadiums/index.ts");
const { clubs } = await import("../src/data/clubs.ts");
const P = await import("../src/lib/passport-core.ts");

const clubById = new Map(clubs.map((c) => [c.id, c]));
// Même construction que getPassportStadiums(), sans passer par les alias Next.
const all = stadiums.map((s) => {
  const host = clubById.get(s.clubId);
  const list = [host, ...(s.coTenantClubIds ?? []).map((id) => clubById.get(id))];
  return {
    id: s.id, slug: s.slug, name: s.name, city: s.city, region: host.region,
    lat: s.latitude, lon: s.longitude,
    clubs: list.map((c) => ({ id: c.id, name: c.name, color: c.colors.primary })),
  };
});

const failures = [];
const check = (ok, msg) => { if (!ok) failures.push(msg); };
const visitsOf = (ids, clubsFor = {}) =>
  Object.fromEntries(ids.map((id) => [id, { first: "2026-09-01", clubs: clubsFor[id] ?? [] }]));

/* -------------------------------------------------------------- partage */
for (const n of [0, 1, 5, all.length]) {
  const ids = all.slice(0, n).map((s) => s.id);
  const back = P.decodeVisits(P.encodeVisits(ids, all), all);
  check(back.length === n && ids.every((id) => back.includes(id)), `aller-retour du code de partage cassé pour ${n} stade(s)`);
}
check(P.decodeVisits("pas-un-code!", all).length === 0, "un code de partage invalide doit donner un passeport vide");
check(P.encodeVisits(all.map((s) => s.id), all).length <= 12, "le code complet doit rester court (≤ 12 caractères)");

/* -------------------------------------------------------------- badges */
const empty = P.computeBadges({}, all);
check(empty.every((b) => !b.unlocked), "aucun badge ne doit être débloqué sur un passeport vide");

const full = P.computeBadges(
  visitsOf(all.map((s) => s.id), Object.fromEntries(all.map((s) => [s.id, s.clubs.map((c) => c.id)]))),
  all,
);
const locked = full.filter((b) => !b.unlocked).map((b) => b.id);
check(locked.length === 0, `un passeport complet doit tout débloquer, restent : ${locked.join(", ")}`);

const ids = new Set(empty.map((b) => b.id));
check(ids.size === empty.length, "deux badges partagent un identifiant");

const one = P.newlyUnlocked({}, visitsOf([all[0].id]), all).map((b) => b.id);
check(one.includes("premier"), "le premier tampon doit débloquer « premier »");

// Un stade partagé ne compte qu'une fois pour les paliers, mais les deux clubs pour son badge.
const shared = all.find((s) => s.clubs.length > 1);
if (shared) {
  const half = P.computeBadges(visitsOf([shared.id], { [shared.id]: [shared.clubs[0].id] }), all);
  const both = P.computeBadges(visitsOf([shared.id], { [shared.id]: shared.clubs.map((c) => c.id) }), all);
  const id = `partage-${shared.id}`;
  check(!half.find((b) => b.id === id).unlocked, `${id} ne doit pas se débloquer avec un seul club`);
  check(both.find((b) => b.id === id).unlocked, `${id} doit se débloquer avec tous les clubs`);
  check(P.computeStats(visitsOf([shared.id]), all).count === 1, "un stade partagé ne compte qu'un tampon");
}

/* -------------------------------------------------------------- distances */
const far = P.farthestPair(all);
const grand = P.computeBadges({}, all).find((b) => b.id === "grand-ecart");
check(far && grand && grand.description.includes(`${Math.round(far.km)} km`), "le badge « grand écart » doit citer la distance calculée");

const sug = P.nextSuggestion(visitsOf([all[0].id]), all);
check(sug && sug.stadium.id !== all[0].id, "la suggestion ne doit pas proposer un stade déjà tamponné");
check(P.nextSuggestion({}, all) === null, "sans tampon, pas de suggestion : on ignore d'où part le supporter");

/* -------------------------------------------------------------- rangs */
const r = P.ranks(all.length);
check(r.every((x, i) => i === 0 || x.from >= r[i - 1].from), "les rangs doivent être dans l'ordre croissant");
check(P.rankFor(all.length, all.length).next === null, "le dernier rang ne doit pas annoncer de suivant");

if (failures.length) {
  console.error(`✗ passeport : ${failures.length} problème(s)`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`✓ passeport · ${all.length} stades · ${empty.length} badges · grand écart ${Math.round(far.km)} km (${far.a.city} ↔ ${far.b.city})`);
