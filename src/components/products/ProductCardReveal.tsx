"use client";

import { useEffect, useRef } from "react";

/**
 * Gives product cards their hover state on devices that never hover.
 *
 * A phone has no pointer, so `group-hover` never fires: the "View product" bar and the
 * second photo were invisible on mobile. This adds `is-revealed` to the card the first
 * time it scrolls into view, which drives the same transition in CSS (see globals.css).
 *
 * Desktop is untouched — the class is only added below the `sm` breakpoint, and mouse
 * users keep hovering. The card also un-reveals when it leaves the viewport on phones, so
 * the animation replays as the shopper moves down the grid instead of every card being
 * permanently "hovered".
 */
export function ProductCardReveal() {
  const ref = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const marker = ref.current;
    const card = marker?.closest(".card-reveal");
    if (!card) return;
    if (typeof IntersectionObserver === "undefined") return;

    const phone = window.matchMedia("(max-width: 639px)");
    if (!phone.matches) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          // Fully in view → reveal; scrolled well past → reset for the next pass.
          if (entry.isIntersecting && entry.intersectionRatio > 0.55) {
            card.classList.add("is-revealed");
          } else if (!entry.isIntersecting) {
            card.classList.remove("is-revealed");
          }
        }
      },
      { threshold: [0, 0.55, 1] },
    );

    observer.observe(card);
    return () => observer.disconnect();
  }, []);

  return <span ref={ref} aria-hidden className="hidden" />;
}
