"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Sommaire collant de la fiche stade.
 *
 * Deux détails qui changent l'usage sur mobile :
 * — la puce active se recentre d'elle-même, sinon on perd le fil dès la
 *   quatrième section puisque les dix puces débordent de l'écran ;
 * — un filet de progression dit où l'on en est dans une page très longue.
 */
export function StadiumSubNav({ anchors }: { anchors: { id: string; label: string }[] }) {
  const [active, setActive] = useState(anchors[0]?.id);
  const [progress, setProgress] = useState(0);
  const railRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    for (const a of anchors) {
      const el = document.getElementById(a.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [anchors]);

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)) : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Garde la puce courante dans le champ de vision, sans bouger la page.
  useEffect(() => {
    const rail = railRef.current;
    const chip = rail?.querySelector<HTMLElement>(`[data-anchor="${active}"]`);
    if (!rail || !chip) return;
    const target = chip.offsetLeft - rail.clientWidth / 2 + chip.clientWidth / 2;
    rail.scrollTo({ left: Math.max(0, target), behavior: "smooth" });
  }, [active]);

  return (
    <nav
      aria-label="Sommaire de la fiche"
      style={{
        position: "sticky",
        top: "var(--header-h)",
        zIndex: 40,
        borderBottom: "1px solid var(--color-line)",
        background: "color-mix(in srgb, var(--color-bg) 90%, transparent)",
        backdropFilter: "saturate(150%) blur(12px)",
      }}
    >
      <div ref={railRef} className="rail" style={{ paddingBlock: "0.625rem", gap: "0.375rem" }}>
        {anchors.map((a) => {
          const on = active === a.id;
          return (
            <a
              key={a.id}
              href={`#${a.id}`}
              data-anchor={a.id}
              aria-current={on ? "true" : undefined}
              style={{
                padding: "0.375rem 0.75rem",
                borderRadius: 999,
                fontSize: "0.8125rem",
                fontWeight: 600,
                whiteSpace: "nowrap",
                color: on ? "var(--color-bg)" : "var(--color-muted)",
                background: on ? "var(--color-text)" : "transparent",
                transition: "background-color .2s, color .2s",
              }}
            >
              {a.label}
            </a>
          );
        })}
      </div>

      <div
        className="read-progress"
        style={{ width: `${progress * 100}%` }}
        aria-hidden="true"
      />
    </nav>
  );
}
