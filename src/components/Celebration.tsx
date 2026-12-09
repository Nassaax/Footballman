"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { type CelebrationDetail, onCelebrate, prefersReducedMotion, thud } from "@/lib/celebrate";
import { Stamp, shortDate } from "./Stamp";

/**
 * Le moment du tampon : il tombe sur la page, les confettis partent aux
 * couleurs du club, et l'on voit ce que ce stade fait avancer.
 *
 * Monté une seule fois dans le layout ; n'importe quel composant le déclenche
 * avec `celebrate()`. Sous « réduire les animations », il reste le tampon et
 * le texte, sans mouvement ni confettis.
 */
export function Celebration() {
  const [detail, setDetail] = useState<CelebrationDetail | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => onCelebrate((d) => setDetail(d)), []);

  const close = useCallback(() => setDetail(null), []);

  useEffect(() => {
    if (!detail) return;
    thud();
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    const stop = prefersReducedMotion() || !canvasRef.current ? undefined : confetti(canvasRef.current, detail.colors);
    return () => {
      window.removeEventListener("keydown", onKey);
      stop?.();
    };
  }, [detail, close]);

  if (!detail) return null;

  const pct = Math.round((detail.count / detail.total) * 100);

  return (
    <div className="celebration" role="dialog" aria-modal="true" aria-labelledby="celebration-title" onClick={close}>
      <canvas ref={canvasRef} className="celebration-canvas" aria-hidden="true" />

      <div className="celebration-body" onClick={(e) => e.stopPropagation()}>
        <div className="stamp-slam">
          <Stamp name={detail.stadiumName} city={detail.city} date={detail.date} color={detail.colors[0]} size={220} tilt={-8} />
        </div>

        <div className="celebration-card">
          <p className="eyebrow" style={{ color: "var(--color-accent)" }}>Tampon ajouté</p>
          <h2 id="celebration-title" className="display" style={{ fontSize: "1.75rem", marginTop: "0.5rem" }}>
            {detail.rank}
          </h2>

          <div className="celebration-progress" aria-label={`${detail.count} stades sur ${detail.total}`}>
            <div className="celebration-bar">
              <span style={{ width: `${pct}%`, background: detail.colors[0] }} />
            </div>
            <p style={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
              {detail.count}<span style={{ color: "var(--color-muted)", fontWeight: 500 }}> / {detail.total}</span>
            </p>
          </div>

          {detail.unlocked.length > 0 ? (
            <ul style={{ display: "grid", gap: "0.5rem", marginTop: "1rem" }}>
              {detail.unlocked.map((b, i) => (
                <li key={b.id} className="badge-pop" style={{ animationDelay: `${0.55 + i * 0.12}s` }}>
                  <span className="badge-medal" aria-hidden="true">★</span>
                  <span>
                    <strong style={{ display: "block", fontSize: "0.9375rem" }}>{b.title}</strong>
                    <span style={{ fontSize: "0.8125rem", color: "var(--color-muted)" }}>{b.description}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : null}

          {detail.next ? (
            <p style={{ marginTop: "1rem", fontSize: "0.875rem", color: "var(--color-muted)" }}>{detail.next}</p>
          ) : null}

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginTop: "1.25rem" }}>
            <Link href="/passeport" className="btn btn-primary" onClick={close}>
              Voir mon passeport
            </Link>
            <button ref={closeRef} type="button" className="btn btn-ghost" onClick={close}>
              Continuer
            </button>
          </div>
          <p style={{ marginTop: "0.75rem", fontSize: "0.75rem", color: "var(--color-muted)" }}>
            Visite du {shortDate(detail.date)} · modifiable dans le passeport
          </p>
        </div>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- confettis */

interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  vr: number;
  w: number;
  h: number;
  color: string;
}

/** Deux salves depuis le tampon, puis gravité. Aucune dépendance, ~1,8 s. */
function confetti(canvas: HTMLCanvasElement, colors: string[]): () => void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = window.innerWidth;
  const H = window.innerHeight;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.scale(dpr, dpr);

  const palette = [...colors, "#ffffff", "#d3ae57"];
  const bits: Bit[] = [];
  const spawn = (n: number, power: number) => {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
      const s = power * (0.45 + Math.random() * 0.75);
      bits.push({
        x: W / 2,
        y: H * 0.34,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        r: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.35,
        w: 6 + Math.random() * 6,
        h: 3 + Math.random() * 4,
        color: palette[(Math.random() * palette.length) | 0],
      });
    }
  };

  let raf = 0;
  let start = 0;
  let second = false;
  // Laisse le tampon toucher la page avant la première salve.
  const delay = window.setTimeout(() => {
    spawn(110, 15);
    raf = requestAnimationFrame(tick);
  }, 260);

  function tick(t: number) {
    if (!start) start = t;
    const elapsed = t - start;
    if (!second && elapsed > 180) {
      spawn(70, 12);
      second = true;
    }
    ctx!.clearRect(0, 0, W, H);
    for (const b of bits) {
      b.vy += 0.32;
      b.vx *= 0.985;
      b.vy *= 0.985;
      b.x += b.vx;
      b.y += b.vy;
      b.r += b.vr;
      ctx!.save();
      ctx!.globalAlpha = Math.max(0, 1 - elapsed / 1900);
      ctx!.translate(b.x, b.y);
      ctx!.rotate(b.r);
      ctx!.fillStyle = b.color;
      ctx!.fillRect(-b.w / 2, -b.h / 2, b.w, b.h * Math.abs(Math.cos(b.r * 2)) + 1);
      ctx!.restore();
    }
    if (elapsed < 1900) raf = requestAnimationFrame(tick);
    else ctx!.clearRect(0, 0, W, H);
  }

  return () => {
    window.clearTimeout(delay);
    cancelAnimationFrame(raf);
  };
}
