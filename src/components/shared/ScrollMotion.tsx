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

    /*
     * Cards are revealed on their own (`.card-anim`), not through the section: a long page has grid
     * rows far below their section's top, and waiting for the section would leave them blank.
     */
    const revealNodes = [
      ...Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]")),
      ...Array.from(document.querySelectorAll<HTMLElement>(".card-anim")),
      /* Images that unmask on entry (Longines-style curtain). */
      ...Array.from(document.querySelectorAll<HTMLElement>("[data-unmask]")),
    ];
    if (reduce) {
      revealNodes.forEach((node) => node.classList.add("is-revealed"));
      return;
    }

    /**
     * Choreography.
     *
     * Every reveal child gets its own delay, written as the `--reveal-delay` custom property:
     *  - inside a product grid the index is **per row** (cards on one line share an `offsetTop`), so
     *    a 4-up row arrives as a wave and the next row starts again at zero — no long tail;
     *  - everywhere else the index is simply the child's position, capped so a long list never
     *    ends with a card waiting a second and a half.
     *
     * Measured from layout (`offsetTop`), not from the viewport, and re-run once the images and
     * fonts have settled — an early measurement saw every card on one line and flattened the wave.
     */
    const stagger = () => {
      const columns = window.matchMedia("(min-width: 1024px)").matches
        ? 4
        : window.matchMedia("(min-width: 768px)").matches
          ? 3
          : 2;

      for (const grid of document.querySelectorAll<HTMLElement>(".product-grid")) {
        let lastTop: number | null = null;
        let position = 0;
        for (const card of Array.from(grid.children) as HTMLElement[]) {
          const top = card.offsetTop;
          if (lastTop === null || Math.abs(top - lastTop) > 4) {
            lastTop = top;
            position = 0;
          }
          card.style.setProperty("--reveal-delay", `${Math.min(position, columns - 1) * 90}ms`);
          position += 1;
        }
      }

      for (const container of document.querySelectorAll<HTMLElement>("[data-reveal]")) {
        if (container.querySelector(".product-grid")) continue;
        (Array.from(container.querySelectorAll<HTMLElement>("[data-reveal-child]")) as HTMLElement[]).forEach(
          (child, index) => {
            if (child.closest(".product-grid")) return;
            child.style.setProperty("--reveal-delay", `${Math.min(index, 5) * 70}ms`);
          },
        );
      }
    };
    stagger();
    /* Re-measure after the first paint settles (images/fonts change row heights). */
    const settleTimer = window.setTimeout(stagger, 900);

    /* ── Reveal ── */
    /*
     * Cards that appear *after* the first paint (a filtered grid swapping in) are never left hidden:
     * a MutationObserver reveals anything new as soon as it is in the DOM. The scroll arrival is a
     * first-impression effect; a filter change should feel instant, not re-animated.
     */
    const reviveNew = (root: Node) => {
      if (!(root instanceof HTMLElement)) return;
      const candidates = [root, ...Array.from(root.querySelectorAll<HTMLElement>("[data-reveal], .card-anim, [data-unmask]"))];
      for (const node of candidates) {
        if (node.matches("[data-reveal], .card-anim, [data-unmask]")) node.classList.add("is-revealed");
      }
    };
    const mutations = new MutationObserver((records) => {
      for (const record of records) {
        record.addedNodes.forEach((node) => reviveNew(node));
      }
    });
    mutations.observe(document.body, { childList: true, subtree: true });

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
    /*
     * Zero-size or fully clipped wrappers (the `[data-unmask]` boxes are absolutely positioned
     * around an image, and a clip-path can keep a box out of IntersectionObserver's reach) are
     * watched through their PARENT, which always has real geometry — otherwise they would stay
     * clipped for ever and the picture would look simply missing.
     */
    revealNodes.forEach((node) => {
      const rect = node.getBoundingClientRect();
      const box = { width: rect.width, height: rect.height };
      if (box.width < 2 || box.height < 2) {
        const parent = node.parentElement;
        if (parent) observer.observe(parent);
      }
      observer.observe(node);
    });

    /* Belt and braces for the clipped wrappers: reveal on a scroll tick when near the viewport. */
    const unmaskNodes = Array.from(document.querySelectorAll<HTMLElement>("[data-unmask]")).filter(
      (node) => !node.classList.contains("is-revealed"),
    );
    const revealUnmasked = () => {
      for (const node of unmaskNodes) {
        let box = node.getBoundingClientRect();
        if (box.width < 2 || box.height < 2) {
          box = (node.parentElement ?? node).getBoundingClientRect();
        }
        if (box.top < window.innerHeight * 0.94 && box.bottom > -80) node.classList.add("is-revealed");
      }
    };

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
    revealUnmasked();
    if (hasMotion) {
      update();
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);
    }
    /* Always listen for scroll while unmask wrappers are waiting — cheap (one rAF-free loop). */
    if (unmaskNodes.length) window.addEventListener("scroll", revealUnmasked, { passive: true });
    /* Re-measure the rows after a resize (the column count changes the stagger pattern). */
    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      window.clearTimeout(settleTimer);
      resizeTimer = window.setTimeout(stagger, 180);
    };
    window.addEventListener("resize", onResize);

    const onVisibility = () => {
      if (document.visibilityState === "visible") onScroll();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      observer.disconnect();
      mutations.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("scroll", revealUnmasked);
      window.removeEventListener("resize", onResize);
      window.clearTimeout(resizeTimer);
      window.clearTimeout(settleTimer);
      document.removeEventListener("visibilitychange", onVisibility);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [pathname]);

  return null;
}
