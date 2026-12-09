/**
 * Contrôle d'intégrité des données éditoriales.
 *
 *   npm test
 *
 * Le site repose sur une promesse : toute donnée susceptible de changer porte
 * sa source et sa date, et rien n'est affirmé sans vérification. Ce script
 * vérifie mécaniquement ce qui peut l'être, pour que la promesse ne dépende
 * pas de la vigilance d'un relecteur.
 *
 * Il surveille en particulier les formes courtes (`Fact.short`), qui sont une
 * dette : elles reformulent une valeur sans être liées à elle. Si quelqu'un
 * corrige un horaire dans `value` sans toucher `short`, la tuile de résumé se
 * met à annoncer un chiffre que la source ne soutient plus. Aucun test ne peut
 * juger d'une équivalence de sens, mais la dérive laisse des traces
 * mécaniques — un chiffre apparu, une réserve disparue — et ce sont celles-là
 * que l'on traque.
 *
 * Aucune dépendance : Node retire les annotations de type lui-même, et le hook
 * ci-dessous ajoute l'extension `.ts` que la résolution ESM exige.
 */
import { registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith(".") && !/\.[a-z]+$/i.test(specifier)) {
      const guess = new URL(specifier + ".ts", context.parentURL);
      if (existsSync(fileURLToPath(guess))) {
        return nextResolve(specifier + ".ts", context);
      }
    }
    return nextResolve(specifier, context);
  },
});

const { stadiums } = await import("../src/data/stadiums/index.ts");

/* --------------------------------------------------------------- réglages */

/**
 * Budget d'une tuile de résumé, en caractères. Mesuré dans le navigateur à
 * 390 px de large : au-delà la valeur passe sur une troisième ligne et se fait
 * rogner par le `line-clamp`. Ce n'est pas une estimation.
 */
const SHORT_MAX = 60;

/**
 * Réserves qui changent la décision du lecteur. Si la valeur complète en porte
 * une, la forme courte doit la porter aussi — sinon elle rassure à tort. Quand
 * la réserve ne tient pas dans la ligne, il faut renoncer à la forme courte,
 * pas la sacrifier.
 *
 * Les marqueurs sont groupés par réserve et non listés à plat : « ce train ne
 * circule pas le week-end » et « pas desservie le week-end » disent la même
 * chose, et exiger la formulation exacte ferait échouer une reformulation
 * pourtant fidèle. On demande donc qu'un marqueur du groupe subsiste.
 *
 * C'est un garde-fou, pas une preuve : il attrape l'oubli franc, pas une
 * reformulation qui changerait le sens en gardant le vocabulaire.
 */
const CAVEATS = [
  {
    label: "restriction de desserte",
    markers: ["week-end", "ne circule pas", "pas desservie", "qu'en semaine"],
  },
  { label: "accès restreint", markers: ["uniquement", "abonnés", "réservé"] },
  { label: "interdiction", markers: ["interdit"] },
  { label: "fermeture", markers: ["fermé", "fermeture"] },
];

/* ------------------------------------------------------------ utilitaires */

const failures = [];
const fail = (where, message) => failures.push({ where, message });

const isFact = (x) =>
  x !== null &&
  typeof x === "object" &&
  "status" in x &&
  (x.status === "verified" || x.status === "to_confirm");

/** Suites de chiffres, pour comparer ce qu'une forme courte avance. */
const digits = (text) => (String(text).match(/\d+/g) ?? []);

const norm = (text) => String(text).toLowerCase();

/** Parcourt un objet et livre chaque `Fact` avec son chemin lisible. */
function* walkFacts(node, path) {
  if (node === null || typeof node !== "object") return;
  if (isFact(node)) {
    yield [path, node];
    return;
  }
  if (Array.isArray(node)) {
    for (const [i, child] of node.entries()) yield* walkFacts(child, `${path}[${i}]`);
    return;
  }
  for (const [key, child] of Object.entries(node)) {
    yield* walkFacts(child, path ? `${path}.${key}` : key);
  }
}

/* --------------------------------------------------------------- contrôles */

let factCount = 0;
let shortCount = 0;

for (const stadium of stadiums) {
  for (const [path, fact] of walkFacts(stadium, "")) {
    const where = `${stadium.slug} · ${path}`;
    factCount++;

    // Une donnée vérifiée sans source ni date est affichée comme un fait sans
    // que le lecteur puisse la contrôler : c'est ce que le site promet de ne
    // jamais faire.
    if (fact.status === "verified") {
      if (fact.value === null || fact.value === undefined) {
        fail(where, "marquée vérifiée mais sans valeur");
      }
      if (!fact.source) fail(where, "vérifiée sans source");
      if (!fact.lastVerified) fail(where, "vérifiée sans date de vérification");
      else if (!/^\d{4}-\d{2}-\d{2}$/.test(fact.lastVerified)) {
        fail(where, `date mal formée : « ${fact.lastVerified} »`);
      }
    }

    // Une donnée à confirmer qui transporte une valeur finira par être
    // affichée un jour, par une vue qui lit `value` sans regarder `status`.
    if (fact.status === "to_confirm" && fact.value !== null && fact.value !== undefined) {
      fail(where, "marquée à confirmer mais porte une valeur");
    }

    if (fact.short === undefined) continue;
    shortCount++;

    const short = fact.short;

    if (fact.status !== "verified") {
      fail(where, "forme courte sur une donnée non vérifiée");
      continue;
    }
    if (typeof short !== "string" || short.trim() === "") {
      fail(where, "forme courte vide");
      continue;
    }
    if (short !== short.trim()) {
      fail(where, "forme courte avec une espace en bord");
    }
    if (short.length > SHORT_MAX) {
      fail(where, `forme courte de ${short.length} caractères, budget ${SHORT_MAX} — la tuile la rognera`);
    }

    const full = String(fact.value);
    if (short.length >= full.length) {
      fail(where, "forme courte pas plus courte que la valeur : elle ne sert à rien et dérivera");
    }

    // Le signe le plus net d'une dérive : un chiffre que la valeur complète
    // ne contient pas. Typiquement un horaire corrigé d'un seul côté.
    const extra = digits(short).filter((d) => !digits(full).includes(d));
    if (extra.length > 0) {
      fail(
        where,
        `la forme courte avance ${extra.map((d) => `« ${d} »`).join(", ")} que la valeur ne contient pas`,
      );
    }

    for (const { label, markers } of CAVEATS) {
      const inFull = markers.filter((m) => norm(full).includes(m));
      if (inFull.length === 0) continue;
      if (markers.some((m) => norm(short).includes(m))) continue;
      fail(
        where,
        `la réserve « ${label} » (${inFull.join(", ")}) disparaît de la forme courte`,
      );
    }
  }
}

/* ----------------------------------------------------------------- rapport */

const checked = `${stadiums.length} stades · ${factCount} données · ${shortCount} formes courtes`;

if (failures.length === 0) {
  console.log(`✓ ${checked} — cohérents`);
  process.exit(0);
}

console.error(`✗ ${checked} — ${failures.length} problème(s)\n`);
for (const { where, message } of failures) {
  console.error(`  ${where}\n    ${message}\n`);
}
process.exit(1);
