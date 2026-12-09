"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Moteur de mouvement du site, monté une fois dans le layout.
 *
 * Tout passe par des attributs posés dans le HTML rendu côté serveur, pour
 * que les pages restent statiques et lisibles sans JavaScript :
 *
 *   data-reveal            l'élément apparaît en glissant quand il entre à l'écran
 *   data-reveal="scale"    … ou en grandissant ; "left", "fade" existent aussi
 *   data-stagger           ses enfants directs apparaissent l'un après l'autre
 *   data-count="27670"     le nombre défile de 0 à sa valeur à l'apparition
 *   .tilt                  la carte s'incline sous le pointeur, reflet compris
 *
 * Les états « caché » n'existent qu'une fois `html.motion` posé par ce
 * composant : sans JavaScript, ou sous « réduire les animations », tout est
 * visible d'emblée et rien ne bouge.
 */
export function Motion() {
  const pathname = usePathname();

  // Une seule fois : activation, inclinaison des cartes.
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches) return;
    document.documentElement.classList.add("motion");

    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!fine) return;

    let current: HTMLElement | null = null;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      const el = (e.target as Element | null)?.closest<HTMLElement>(".tilt") ?? null;
      if (current && current !== el) reset(current);
      current = el;
      if (!el) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        el.style.setProperty("--rx", `${(0.5 - y) * 7}deg`);
        el.style.setProperty("--ry", `${(x - 0.5) * 9}deg`);
        el.style.setProperty("--mx", `${x * 100}%`);
        el.style.setProperty("--my", `${y * 100}%`);
        el.classList.add("is-tilting");
      });
    };
    const reset = (el: HTMLElement) => {
      el.classList.remove("is-tilting");
      el.style.removeProperty("--rx");
      el.style.removeProperty("--ry");
    };
    const onLeave = () => {
      if (current) reset(current);
      current = null;
    };
    document.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      document.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(raf);
    };
  }, []);

  // À chaque page : apparitions et compteurs.
  useEffect(() => {
    if (!document.documentElement.classList.contains("motion")) return;

    const number = new Intl.NumberFormat("fr-BE");
    const count = (el: HTMLElement) => {
      const target = Number(el.dataset.count);
      if (!Number.isFinite(target) || el.dataset.counted) return;
      el.dataset.counted = "1";
      const suffix = el.dataset.suffix ?? "";
      const start = performance.now();
      const dur = Math.min(1800, 700 + Math.log10(Math.max(target, 10)) * 220);
      const tick = (t: number) => {
        const k = Math.min(1, (t - start) / dur);
        const eased = 1 - Math.pow(1 - k, 4);
        el.textContent = number.format(Math.round(target * eased)) + suffix;
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          el.setAttribute("data-in", ""); // attribut, pas classe : React réécrit className au rendu suivant
          if (el.dataset.count) count(el);
          el.querySelectorAll<HTMLElement>("[data-count]").forEach(count);
          io.unobserve(el);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );

    const scan = (root: ParentNode) => {
      root.querySelectorAll<HTMLElement>("[data-stagger]").forEach((parent) => {
        Array.from(parent.children).forEach((child, i) => {
          const c = child as HTMLElement;
          c.style.setProperty("--i", String(Math.min(i, 12)));
          if (!c.hasAttribute("data-reveal")) c.setAttribute("data-reveal", parent.dataset.stagger || "");
        });
      });
      root.querySelectorAll<HTMLElement>("[data-reveal]:not([data-in]), [data-count]:not([data-counted])").forEach((el) => {
        // Ce qui est déjà à l'écran au chargement apparaît tout de suite, sans attendre un défilement.
        io.observe(el);
      });
    };

    scan(document);
    // Les composants clients (passeport, favoris) arrivent après l'hydratation.
    const mo = new MutationObserver((records) => {
      for (const r of records) r.addedNodes.forEach((n) => n instanceof HTMLElement && scan(n.parentElement ?? n));
    });
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, [pathname]);

  return null;
}
