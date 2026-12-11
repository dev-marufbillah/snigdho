"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * The 3D layer — pointer parallax, card tilt and the hero "camera".
 *
 * Why hand-written instead of three.js: the owner wants the *cinematic 3D* look with a fast load on
 * Bangladeshi mobile, and none of this needs a scene graph. Everything is a few millimetres of
 * `rotateX/rotateY` written straight onto existing elements, composited by the GPU:
 *
 *  - `[data-tilt]` elements (product cards, tiles) lean toward the cursor and a highlight follows it.
 *  - any section containing `[data-tilt]` gets `.tilt-scene` (a perspective + a shared vanishing point),
 *    so a grid reads as objects standing on one table instead of flat pictures.
 *  - `[data-hero-3d]` receives the pointer as `--mx / --my` (a slow, damped drift of the hero photo).
 *
 * Bugs this avoids on purpose:
 *  - the transform is written to `card.style.transform` and cleared on leave, and it is applied to the
 *    card itself — never to the `img`, whose Tailwind `group-hover:scale` must keep working.
 *  - no `preserve-3d` on cards that carry an `overflow-hidden` photo: that combination reparents the
 *    photo's own filter/scroll layer onto the page in Chrome.
 *  - everything is off under `prefers-reduced-motion` and on touch-only devices (there is no cursor to
 *    follow; touch keeps the existing tap-to-reveal).
 */
export function Tilt3D() {
  const pathname = usePathname();

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (reduce || !fine) return;

    /* Sections that hold tilt cards become one scene: shared perspective, shared vanishing point. */
    const scenes = new Set<HTMLElement>();
    document.querySelectorAll<HTMLElement>("[data-tilt]").forEach((card) => {
      const scene = card.closest<HTMLElement>("[data-reveal], section, .product-grid") ?? card.parentElement;
      if (scene) scenes.add(scene);
    });
    scenes.forEach((scene) => scene.classList.add("tilt-scene"));

    const heroNodes = Array.from(document.querySelectorAll<HTMLElement>("[data-hero-3d]"));

    let frame = 0;
    let pointerX = 0;
    let pointerY = 0;
    let smoothX = 0;
    let smoothY = 0;

    const applyTilt = () => {
      frame = 0;
      /* Hero: a damped drift, so the photo lags the cursor like a camera on a slider. */
      smoothX += (pointerX - smoothX) * 0.08;
      smoothY += (pointerY - smoothY) * 0.08;
      for (const node of heroNodes) {
        node.style.setProperty("--mx", smoothX.toFixed(4));
        node.style.setProperty("--my", smoothY.toFixed(4));
      }
      if (Math.abs(pointerX - smoothX) > 0.001 || Math.abs(pointerY - smoothY) > 0.001) {
        frame = window.requestAnimationFrame(applyTilt);
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      /* Normalised −1 … 1 from the centre of the viewport, for the hero camera. */
      pointerX = (event.clientX / window.innerWidth) * 2 - 1;
      pointerY = (event.clientY / window.innerHeight) * 2 - 1;
      if (!frame && heroNodes.length) frame = window.requestAnimationFrame(applyTilt);
    };

    /* Card tilt — delegated, one listener for the page, not one per card. */
    const onCardMove = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      const card = target?.closest<HTMLElement>("[data-tilt]");
      if (!card) return;
      const rect = card.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width;
      const py = (event.clientY - rect.top) / rect.height;
      const rotateY = (px - 0.5) * 10; // ±5°
      const rotateX = (0.5 - py) * 8; //  ±4°
      card.style.setProperty("--tx", `${rotateX.toFixed(2)}deg`);
      card.style.setProperty("--ty", `${rotateY.toFixed(2)}deg`);
      card.style.setProperty("--px", `${(px * 100).toFixed(1)}%`);
      card.style.setProperty("--py", `${(py * 100).toFixed(1)}%`);
      card.classList.add("is-tilting");
    };

    const onCardLeave = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      const card = target?.closest<HTMLElement>("[data-tilt]");
      if (!card) return;
      if (event.relatedTarget instanceof Node && card.contains(event.relatedTarget)) return;
      card.classList.remove("is-tilting");
      card.style.removeProperty("--tx");
      card.style.removeProperty("--ty");
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointermove", onCardMove, { passive: true });
    document.addEventListener("pointerout", onCardLeave, { passive: true });

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointermove", onCardMove);
      document.removeEventListener("pointerout", onCardLeave);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [pathname]);

  return null;
}
