"use client";

import { useEffect, useState } from "react";
import { prefersReducedMotion } from "@/lib/celebrate";

/** Anneau de progression : il se remplit et le chiffre défile à l'arrivée. */
export function ProgressRing({ value, total, size = 160 }: { value: number; total: number; size?: number }) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setShown(value);
      return;
    }
    let raf = 0;
    const from = 0;
    const start = performance.now();
    const dur = 900;
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / dur);
      const eased = 1 - Math.pow(1 - k, 3);
      setShown(from + (value - from) * eased);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  const r = 44;
  const c = 2 * Math.PI * r;
  const frac = total ? shown / total : 0;

  return (
    <div className="progress-ring" style={{ width: size, height: size }} role="img" aria-label={`${value} stades tamponnés sur ${total}`}>
      <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--color-line)" strokeWidth="7" />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke="var(--color-accent)"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - frac)}
          transform="rotate(-90 50 50)"
        />
      </svg>
      <div className="progress-ring-label" aria-hidden="true">
        <span className="display" style={{ fontSize: size * 0.27 }}>{Math.round(shown)}</span>
        <span style={{ fontSize: size * 0.085, color: "var(--color-muted)", fontWeight: 600 }}>sur {total}</span>
      </div>
    </div>
  );
}
