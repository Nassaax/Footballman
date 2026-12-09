import { useId } from "react";

/**
 * Tampon de passeport, en SVG : net à toutes les tailles, lisible en clair
 * comme en sombre, et sans image tierce. L'encre est la couleur du club.
 */
export function Stamp({
  name,
  city,
  date,
  color,
  size = 140,
  tilt = 0,
  muted = false,
}: {
  name: string;
  city: string;
  /** AAAA-MM-JJ ; absent pour un tampon encore vierge. */
  date?: string;
  color: string;
  size?: number;
  tilt?: number;
  /** Tampon pas encore obtenu : contour en pointillés, sans encre. */
  muted?: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  const ring = `ring-${uid}`;
  const rough = `rough-${uid}`;
  const lines = wrap(name.toUpperCase(), 11, 3);
  // Une encre trop sombre (Charleroi) ou trop claire disparaîtrait sur l'un
  // des deux thèmes : elle prend alors la couleur du texte, lisible partout.
  const ink = muted || !legible(color) ? "currentColor" : color;
  // Le nom doit tenir dans l'anneau intérieur (≈ 112 unités utiles) : on
  // réduit le corps d'après la ligne la plus longue plutôt que de déborder.
  const longest = Math.max(...lines.map((l) => l.length));
  const fontSize = Math.min(lines.length >= 3 ? 16 : 21, 112 / (longest * 0.66));

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      role="img"
      aria-label={muted ? `${name} : pas encore tamponné` : `Tampon ${name}${date ? `, ${shortDate(date)}` : ""}`}
      style={{ transform: `rotate(${tilt}deg)`, display: "block", overflow: "visible" }}
    >
      <defs>
        <path id={ring} d="M100,100 m-74,0 a74,74 0 1,1 148,0 a74,74 0 1,1 -148,0" />
        {/* Grain d'encre : le tampon ne doit pas avoir l'air imprimé au laser. */}
        <filter id={rough} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.75 1.32" result="m" />
          <feComposite in="SourceGraphic" in2="m" operator="in" />
        </filter>
      </defs>

      <g
        filter={muted ? undefined : `url(#${rough})`}
        fill="none"
        stroke={ink}
        opacity={muted ? 0.38 : 0.92}
      >
        <circle cx="100" cy="100" r="94" strokeWidth={muted ? 2 : 5} strokeDasharray={muted ? "6 6" : undefined} />
        <circle cx="100" cy="100" r="62" strokeWidth="2" strokeDasharray={muted ? "4 5" : undefined} />
        <text
          fill={ink}
          stroke="none"
          fontFamily="var(--font-display)"
          fontWeight="800"
          fontSize="12.5"
        >
          {/* textLength répartit le texte sur tout le tour, quelle que soit la ville. */}
          <textPath href={`#${ring}`} textLength={452} lengthAdjust="spacing">
            {`${city.toUpperCase()} · STADIA BELGICA · PASSEPORT DES STADES · `}
          </textPath>
        </text>

        <g fill={ink} stroke="none" fontFamily="var(--font-display)" textAnchor="middle">
          {lines.map((l, i) => (
            <text
              key={i}
              x="100"
              y={100 + (i - (lines.length - 1) / 2) * (fontSize + 2) + fontSize * 0.34 - (date ? 8 : 0)}
              fontWeight="900"
              fontSize={fontSize}
              letterSpacing="-0.3"
            >
              {l}
            </text>
          ))}
          {date ? (
            <text x="100" y={100 + ((lines.length + 1) / 2) * (fontSize + 2) + 4} fontWeight="700" fontSize="11" letterSpacing="1.6">
              {shortDate(date).toUpperCase()}
            </text>
          ) : null}
        </g>
      </g>
    </svg>
  );
}

/** Découpe un nom en lignes courtes sans couper les mots. */
function wrap(text: string, max: number, maxLines: number): string[] {
  // Les noms composés se coupent aussi au trait d'union : « MAURICE- / DUFRASNE ».
  const words = text.split(/\s+/).flatMap((w) => (w.length > max && w.includes("-") ? w.replace(/-/g, "-\u0000").split("\u0000") : [w]));
  const lines: string[] = [];
  for (const w of words) {
    const last = lines[lines.length - 1];
    const glue = last?.endsWith("-") ? "" : " ";
    if (last && (last + glue + w).length <= max) lines[lines.length - 1] = `${last}${glue}${w}`;
    else lines.push(w);
  }
  if (lines.length > maxLines) {
    const head = lines.slice(0, maxLines - 1);
    head.push(lines.slice(maxLines - 1).join(" "));
    return head;
  }
  return lines;
}

/** « 9 déc. 2026 » — midi local, pour qu'aucun fuseau ne recule la date d'un jour. */
export function shortDate(iso: string): string {
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("fr-BE", { day: "numeric", month: "short", year: "numeric" }).format(d);
}

/** Vrai si la couleur reste lisible sur fond clair comme sur fond sombre. */
function legible(hex: string): boolean {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return true;
  const n = parseInt(m[1], 16);
  const lin = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const L = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  return L > 0.035 && L < 0.6;
}
