"use client";

import type { Badge } from "./passport-core";

export interface CelebrationDetail {
  stadiumName: string;
  city: string;
  date: string;
  /** Couleurs du club : encre du tampon et confettis. */
  colors: string[];
  count: number;
  total: number;
  rank: string;
  unlocked: Badge[];
  /** Ce qui reste pour le prochain palier, en une phrase. */
  next: string | null;
}

const EVENT = "stadia:celebrate";

export function celebrate(detail: CelebrationDetail) {
  window.dispatchEvent(new CustomEvent<CelebrationDetail>(EVENT, { detail }));
}

export function onCelebrate(handler: (d: CelebrationDetail) => void) {
  const listener = (e: Event) => handler((e as CustomEvent<CelebrationDetail>).detail);
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}

/** Petite secousse sur mobile : le tampon « tombe » dans la main. */
export function thud() {
  try {
    navigator.vibrate?.([14, 50, 22]);
  } catch {
    /* non pris en charge */
  }
}

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
