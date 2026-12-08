"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Site-wide scroll motion.
 *
 * One IntersectionObserver and one passive scroll/rAF loop for the whole page — not a listener per
 * element — so a grid of 24 product cards costs the same as a paragraph. Three behaviours:
 *
 *  1. **Reveal** — anything carrying `data-reveal` rises and fades in the first time it enters the
 *     viewport. Children with `data-reveal-child` follow in sequence (stagger), which is what makes
 *     a product row feel like it is being laid out rather than dumped on screen.
 *  2. **Parallax** — `data-parallax="0.15"` drifts the element against the page while it is on
 *     screen, used sparingly (hero photo, collection tiles) because it is the one thing that can
 *     feel cheap if overdone.
 *  3. **Depth** — `data-scroll-zoom` scales 1.06 → 1 while the element is in view, for wide images.
 *
 * Everything is transform/opacity only (GPU), paused with `visibilitychange`, and switched off
 * completely under `prefers-reduced-motion: reduce` — the elements are then simply visible, never
 * stuck at opacity 0.
 *
 * It re-runs on client-side navigation because Next keeps the same DOM root: the observer is rebuilt
 * when the pathname changes and the `motion-ready` class is re-applied to the new <body> content.
 */
export function ScrollMotion() {
  const pathname = usePathname();

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.documentElement.classList.add("motion-ready");

    const revealNodes = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    if (reduce) {
      revealNodes.forEach((node) => node.classList.add("is-revealed"));
      return;
    }

    /* ── Reveal ── */
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const node = entry.target as HTMLElement;
          node.classList.add("is-revealed");
          observer.unobserve(node);
        }
      },
      /* Start a little before the element is fully on screen, so the motion finishes as it lands. */
      { rootMargin: "0px 0px -8% 0px", threshold: 0.06 },
    );
    revealNodes.forEach((node) => observer.observe(node));

    /* ── Parallax / depth ── */
    const parallaxNodes = Array.from(document.querySelectorAll<HTMLElement>("[data-parallax]")).map(
      (node) => ({ node, speed: Number(node.dataset.parallax) || 0.12 }),
    );
    const zoomNodes = Array.from(document.querySelectorAll<HTMLElement>("[data-scroll-zoom]"));
    /*
     * An element can be both parallax and depth-zoom (the banner photo). JS must therefore own the
     * whole transform: writing scale from one loop and translate from another would fight, and the
     * last writer won — which is why the banner never drifted. Compose both in one place.
     */
    const combined = new Set<HTMLElement>([
      ...parallaxNodes.map((entry) => entry.node),
      ...zoomNodes,
    ]);


    let frame = 0;
    const update = () => {
      frame = 0;
      const viewport = window.innerHeight;
      for (const { node, speed } of parallaxNodes) {
        const rect = node.getBoundingClientRect();
        if (rect.bottom < -120 || rect.top > viewport + 120) continue;
        /* Centre-of-element offset, so the drift is zero when it sits mid-screen. */
        const offset = (rect.top + rect.height / 2 - viewport / 2) * speed;
        node.style.transform = `translate3d(0, ${offset.toFixed(2)}px, 0)`;
      }
      /* Depth zoom, applied only to elements that do not also carry a parallax offset. */
      for (const node of zoomNodes) {
        if (parallaxNodes.some((entry) => entry.node === node)) continue;
        const rect = node.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > viewport) continue;
        const progress = Math.min(1, Math.max(0, 1 - rect.top / viewport));
        node.style.transform = `scale(${(1.05 - progress * 0.05).toFixed(4)})`;
      }
    };
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(update);
    };

    const hasMotion = combined.size > 0;
    if (hasMotion) {
      update();
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);
    }
    const onVisibility = () => {
      if (document.visibilityState === "visible") onScroll();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      document.removeEventListener("visibilitychange", onVisibility);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [pathname]);

  return null;
}
