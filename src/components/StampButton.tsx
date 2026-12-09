"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { passportStore, usePassport } from "@/lib/passport";
import { stampStadium } from "@/lib/passport-actions";
import type { PassportStadium } from "@/lib/passport-core";
import { track } from "@/lib/analytics";
import { shortDate } from "./Stamp";

const StampIcon = ({ filled }: { filled?: boolean }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9" fill={filled ? "currentColor" : "none"} fillOpacity={filled ? 0.18 : 0} />
    {filled ? <path d="m8 12.5 2.6 2.6L16.5 9" /> : <path d="M12 7.5v9M7.5 12h9" />}
  </svg>
);

/**
 * « J'y suis allé » : le geste qui remplit le passeport, posé dans le hero de
 * chaque fiche. Pour un stade partagé, on demande quel club recevait, parce
 * que c'est ce qui distingue un match du Club d'un match du Cercle.
 */
export function StampButton({ stadiumId, all }: { stadiumId: string; all: PassportStadium[] }) {
  const { visits, ready } = usePassport();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const stadium = all.find((s) => s.id === stadiumId);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!stadium) return null;
  const visit = ready ? visits[stadium.id] : undefined;
  const shared = stadium.clubs.length > 1;
  const missing = visit ? stadium.clubs.filter((c) => !visit.clubs.includes(c.id)) : [];

  const stamp = (clubId?: string) => {
    setOpen(false);
    stampStadium(stadium, all, clubId);
  };

  return (
    <div ref={wrapRef} style={{ position: "relative" }}>
      {visit ? (
        <button
          type="button"
          className="btn stamp-btn is-stamped"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          <StampIcon filled />
          <span>Tamponné · {shortDate(visit.first)}</span>
        </button>
      ) : (
        <button
          type="button"
          className="btn stamp-btn"
          aria-expanded={shared ? open : undefined}
          onClick={() => (shared ? setOpen((o) => !o) : stamp(stadium.clubs[0].id))}
          disabled={!ready}
        >
          <StampIcon />
          <span>J'y suis allé</span>
        </button>
      )}

      {open ? (
        <div className="stamp-menu" role="menu">
          {!visit ? (
            <>
              <p className="eyebrow" style={{ padding: "0.25rem 0.5rem 0.5rem" }}>Qui recevait ?</p>
              {stadium.clubs.map((c) => (
                <button key={c.id} type="button" role="menuitem" onClick={() => stamp(c.id)}>
                  <span className="dot" style={{ background: c.color }} />
                  {c.name}
                </button>
              ))}
              <button type="button" role="menuitem" onClick={() => stamp()}>
                <span className="dot" style={{ background: "var(--color-line)" }} />
                Je ne sais plus
              </button>
            </>
          ) : (
            <>
              {missing.map((c) => (
                <button key={c.id} type="button" role="menuitem" onClick={() => stamp(c.id)}>
                  <span className="dot" style={{ background: c.color }} />
                  {shared ? `J'ai aussi vu ${c.name}` : `J'ai vu ${c.name} ici`}
                </button>
              ))}
              <Link href="/passeport" role="menuitem" onClick={() => setOpen(false)}>
                Ouvrir mon passeport
              </Link>
              <button
                type="button"
                role="menuitem"
                className="danger"
                onClick={() => {
                  passportStore.remove(stadium.id);
                  track("passport_unstamp", { id: stadium.id });
                  setOpen(false);
                }}
              >
                Retirer le tampon
              </button>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
