"use client";

import { useEffect, useRef } from "react";

/**
 * Turns the card's hover state on for touch screens — but only on demand.
 *
 * A phone has no pointer, so `group-hover` never fires and the "View product" bar was
 * invisible. Showing it on every card the moment it scrolls into view was too much: the
 * grid read as a wall of dark bars.
 *
 * Instead the card is *activated* — hover, tap, or keyboard focus — and the bar then
 * rises from the bottom edge. Tapping anywhere else puts the card back to rest.
 * Desktop mouse users are untouched: they keep plain CSS `:hover`.
 */
export function ProductCardReveal() {
  const ref = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const marker = ref.current;
    const card = marker?.closest(".card-reveal") as HTMLElement | null;
    if (!card) return;

    const touch = window.matchMedia("(hover: none)");
    if (!touch.matches) return;

    const siblings = () => {
      const root = card.closest(".product-grid") ?? document.body;
      return [...root.querySelectorAll<HTMLElement>(".card-reveal")];
    };
    const rest = () => siblings().forEach((other) => other.classList.remove("is-active"));

    const activate = (event: Event) => {
      // Tapping a second card should not leave the first one open.
      if (event.type === "pointerdown") rest();
      card.classList.add("is-active");
    };

    card.addEventListener("pointerdown", activate);
    card.addEventListener("focusin", activate);
    card.addEventListener("mouseenter", activate);

    // Tapping anywhere outside this card (or scrolling on) closes it again.
    const onPointerDown = (event: PointerEvent) => {
      if (!card.contains(event.target as Node)) card.classList.remove("is-active");
    };
    document.addEventListener("pointerdown", onPointerDown);

    return () => {
      card.removeEventListener("pointerdown", activate);
      card.removeEventListener("focusin", activate);
      card.removeEventListener("mouseenter", activate);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  return <span ref={ref} aria-hidden className="hidden" />;
}
