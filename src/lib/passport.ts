"use client";

import { useSyncExternalStore } from "react";
import type { Visits } from "./passport-core";

/**
 * Stockage du passeport, côté navigateur, sans compte.
 *
 * Un seul magasin pour toute la page : le bouton du hero, la célébration et
 * la pastille d'une carte doivent changer ensemble, au même instant. D'où
 * `useSyncExternalStore` plutôt qu'un état local par composant, et l'écoute de
 * l'événement `storage` pour suivre aussi les autres onglets.
 */

const KEY = "stadia.passport.v1";
const EMPTY: Visits = {};

let cache: Visits | null = null;
const listeners = new Set<() => void>();

function parse(raw: string | null): Visits {
  if (!raw) return EMPTY;
  try {
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== "object") return EMPTY;
    const out: Visits = {};
    for (const [id, rec] of Object.entries(data as Record<string, unknown>)) {
      if (!rec || typeof rec !== "object") continue;
      const r = rec as { first?: unknown; clubs?: unknown };
      if (typeof r.first !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(r.first)) continue;
      out[id] = {
        first: r.first,
        clubs: Array.isArray(r.clubs) ? r.clubs.filter((c): c is string => typeof c === "string") : [],
      };
    }
    return out;
  } catch {
    return EMPTY;
  }
}

function read(): Visits {
  if (cache) return cache;
  try {
    cache = parse(window.localStorage.getItem(KEY));
  } catch {
    cache = EMPTY; // stockage bloqué : le passeport vit en mémoire le temps de la visite
  }
  return cache;
}

function write(next: Visits) {
  cache = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* mode privé : on garde la version en mémoire */
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Date du jour au format AAAA-MM-JJ, dans le fuseau du supporter. */
export function today(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const passportStore = {
  get: read,
  stamp(stadiumId: string, clubId?: string) {
    const prev = read();
    const rec = prev[stadiumId];
    const clubs = new Set(rec?.clubs ?? []);
    if (clubId) clubs.add(clubId);
    write({ ...prev, [stadiumId]: { first: rec?.first ?? today(), clubs: [...clubs] } });
  },
  setDate(stadiumId: string, date: string) {
    const prev = read();
    if (!prev[stadiumId] || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    write({ ...prev, [stadiumId]: { ...prev[stadiumId], first: date } });
  },
  remove(stadiumId: string) {
    const prev = read();
    if (!prev[stadiumId]) return;
    const next = { ...prev };
    delete next[stadiumId];
    write(next);
  },
  clear() {
    write({});
  },
};

/**
 * Le passeport courant. `ready` reste faux au rendu serveur et à
 * l'hydratation, pour ne jamais afficher « 0 stade » à quelqu'un qui en a dix.
 */
export function usePassport(): { visits: Visits; ready: boolean } {
  const visits = useSyncExternalStore(subscribe, read, () => EMPTY);
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return { visits, ready };
}
