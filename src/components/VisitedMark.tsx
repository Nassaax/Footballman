"use client";

import { usePassport } from "@/lib/passport";

/** Pastille « tamponné » posée sur une carte de stade déjà visité. */
export function VisitedMark({ stadiumId }: { stadiumId: string }) {
  const { visits, ready } = usePassport();
  if (!ready || !visits[stadiumId]) return null;
  return (
    <span className="visited-mark" title="Déjà tamponné dans votre passeport">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m6 12.5 4 4L18 8" />
      </svg>
      Tamponné
    </span>
  );
}
