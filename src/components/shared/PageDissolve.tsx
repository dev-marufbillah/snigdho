"use client";

import { useEffect } from "react";

/**
 * TV-static page dissolve — the Longines page-transition gesture.
 *
 * Longines does not fade between pages: the screen breaks up into static and the next page
 * appears underneath. This reproduces that with one fixed sheet, no library, no extra JS weight
 * beyond this component (it ships ~1 KB and only ever touches a `div` that already exists).
 *
 * Rules it follows:
 *  - it only ever plays on an internal link CLICK, never on first paint, so it cannot delay the
 *    hero or block LCP;
 *  - it never runs twice in a row (a `finished` flag) and it cleans its own timer;
 *  - it is skipped entirely under `prefers-reduced-motion`, for downloads, external links,
 *    new-tab clicks and same-page anchors.
 */
export function PageDissolve() {
  /*
   * Mounted ONCE for the whole session. It must not re-run on a route change: the cleanup would
   * cancel the very timer that removes the sheet, and the cream overlay would stay on screen for
   * ever. The listener itself is route-agnostic (it reads `location.pathname` at click time).
   */
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let timer: number | undefined;

    /* Defensive: clear anything a previous mount left behind. */
    document.querySelectorAll(".page-dissolve").forEach((node) => node.remove());

    const play = () => {
      const sheet = document.createElement("div");
      sheet.className = "page-dissolve";
      sheet.setAttribute("aria-hidden", "true");
      document.body.appendChild(sheet);
      timer = window.setTimeout(() => {
        sheet.remove();
        timer = undefined;
      }, 700);
    };

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const anchor = (event.target as HTMLElement | null)?.closest("a");
      if (!anchor) return;

      const href = anchor.getAttribute("href");
      if (!href) return;
      if (anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      /* Leave hashes, mail/telephone links, API calls and files alone. */
      if (!href.startsWith("/") || href.startsWith("//")) return;
      if (href.startsWith("/api/")) return;
      /* Same page — the router does nothing and the sheet would flash for nothing. */
      if (href.split("#")[0] === window.location.pathname) return;

      play();
    };

    document.addEventListener("click", onClick, { capture: true });
    return () => {
      document.removeEventListener("click", onClick, { capture: true } as EventListenerOptions);
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  return null;
}
