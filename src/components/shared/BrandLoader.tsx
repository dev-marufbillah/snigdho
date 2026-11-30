"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/**
 * Brand mark used by every loading surface.
 *
 * The same SVG mark the header uses, drawn with stroke animation so it "writes"
 * itself instead of popping in. Geometric, monochrome, no spinner — this is the
 * first frame a visitor sees, so it has to look composed rather than busy.
 */
export function BrandMark({ size = 44, tone = "dark" }: { size?: number; tone?: "dark" | "light" }) {
  const color = tone === "light" ? "#f4efe7" : "#1c1917";
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden
      className="snigdho-mark"
    >
      <path
        d="M16 4c0 4-3 6-6 7 3 1 6 3 6 7 0-4 3-6 6-7-3-1-6-3-6-7Z"
        stroke={color}
        strokeWidth="1.15"
        strokeLinejoin="round"
        className="snigdho-mark-line"
      />
      <path
        d="M16 18v10"
        stroke={color}
        strokeWidth="1.15"
        strokeLinecap="round"
        className="snigdho-mark-line snigdho-mark-line-2"
      />
      <path
        d="M16 24c-2.6 0-4.6-1.6-5.4-3.8M16 27c2.2 0 4-1.2 5-2.9"
        stroke={color}
        strokeWidth="1"
        strokeLinecap="round"
        className="snigdho-mark-line snigdho-mark-line-3"
      />
    </svg>
  );
}

/** Wordmark + optional caption, revealed letter-spacing style. */
export function BrandLockup({
  tone = "dark",
  caption,
  size = 26,
  animate = true,
}: {
  tone?: "dark" | "light";
  caption?: string;
  size?: number;
  animate?: boolean;
}) {
  const color = tone === "light" ? "#f4efe7" : "#1c1917";
  return (
    <div className="flex flex-col items-center">
      <BrandMark size={size + 48} tone={tone} />
      <span
        className={cn("mt-2 font-serif leading-none", animate && "snigdho-lockup")}
        style={{ color, fontSize: size, letterSpacing: "0.18em" }}
      >
        SNIGDHO
      </span>
      <span className="mt-2 flex w-full max-w-[140px] items-center gap-2" aria-hidden>
        <span className="snigdho-rule h-px flex-1" style={{ background: `${color}44` }} />
        <span
          className="text-[7.5px] font-medium uppercase tracking-[0.34em]"
          style={{ color: `${color}aa` }}
        >
          {caption ?? "Fashion"}
        </span>
        <span className="snigdho-rule h-px flex-1" style={{ background: `${color}44` }} />
      </span>
    </div>
  );
}

/**
 * Full-page loader.
 *
 * Used by route-level `loading.tsx`. It fades in rather than flashing: a fast
 * navigation never shows it at all, a slow one shows the mark while the content
 * streams in underneath.
 */
export function PageLoader({ label = "Preparing your page" }: { label?: string }) {
  return (
    <div className="flex min-h-[62vh] w-full items-center justify-center px-6 py-24">
      <div className="flex flex-col items-center">
        <BrandLockup size={22} />
        <span className="mt-7 h-px w-24 overflow-hidden bg-line" aria-hidden>
          <span className="snigdho-sweep block h-px w-1/2 bg-ink/70" />
        </span>
        <p className="mt-4 text-[9.5px] uppercase tracking-[0.32em] text-muted">{label}</p>
      </div>
    </div>
  );
}

/**
 * First-visit brand intro.
 *
 * The mark is rendered **from the very first frame** — the copy exists in the server
 * payload, so the browser paints the logo before the hero, not after it. It used to be
 * mounted only after hydration, which is why the site appeared first and the logo then
 * swept in over it; that is exactly the order this component exists to prevent.
 *
 * Sequence: mark + wordmark + rules draw themselves in, hold for a beat, the curtain
 * lifts off the top — then the page is interactive. Once per session, home page only,
 * and skipped entirely for `prefers-reduced-motion`.
 */
export function BrandIntro() {
  const pathname = usePathname();
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    // Not the landing page: nothing to play.
    if (pathname !== "/") {
      setHidden(true);
      document.documentElement.classList.remove("snigdho-intro-locked");
      return;
    }

    // Repeat visit in the same session, or reduced motion: drop the curtain that the
    // server already painted (the CSS keeps it invisible in the reduced-motion case).
    let seen = false;
    try {
      seen = window.sessionStorage.getItem("snigdho:intro") === "1";
    } catch {
      seen = false;
    }
    if (seen) {
      setHidden(true);
      document.documentElement.classList.remove("snigdho-intro-locked");
      return;
    }

    let timer: number | undefined;
    const play = () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        try {
          window.sessionStorage.setItem("snigdho:intro", "1");
        } catch {
          /* ignore */
        }
        setHidden(true);
        document.documentElement.classList.remove("snigdho-intro-locked");
        return;
      }
      // Runs alongside the CSS curtain animation; the timeout only decides when the
      // component unmounts so it cannot intercept clicks afterwards.
      timer = window.setTimeout(() => {
        try {
          window.sessionStorage.setItem("snigdho:intro", "1");
        } catch {
          /* ignore */
        }
        document.documentElement.classList.remove("snigdho-intro-locked");
        setHidden(true);
      }, INTRO_MS);
    };

    // If the fonts are still swapping in, start once they are ready so the wordmark
    // does not animate in a fallback face and then visibly jump.
    const fontsReady = document.fonts?.ready;
    if (fontsReady) {
      void fontsReady.then(play);
    } else {
      play();
    }

    return () => {
      if (timer) window.clearTimeout(timer);
      document.documentElement.classList.remove("snigdho-intro-locked");
    };
  }, [pathname]);

  if (hidden) return null;

  return (
    <div className="snigdho-intro fixed inset-0 z-[100] flex items-center justify-center bg-ivory" aria-hidden>
      <div className="snigdho-intro-inner">
        <BrandLockup size={24} caption="Fashion" />
      </div>
      {/* A light sweep across the mark as the curtain lifts. */}
      <span className="snigdho-intro-sheen" aria-hidden />
    </div>
  );
}

/** Curtain lifetime in ms — keep in sync with `.snigdho-intro` in globals.css. */
const INTRO_MS = 1750;

/**
 * Top progress bar for client-side navigations.
 *
 * Starts on any internal link click / history change and completes on the new
 * pathname. Deliberately thin (1px) and brand-coloured: the point is to reassure,
 * not to decorate.
 */
export function RouteProgress() {
  const pathname = usePathname();
  const [phase, setPhase] = useState<"idle" | "loading" | "done">("idle");

  useEffect(() => {
    setPhase("done");
    const timer = window.setTimeout(() => setPhase("idle"), 320);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  useEffect(() => {
    // Links are the overwhelming majority of navigations, and link clicks are
    // observable without touching Next internals. Client fetches that push() from
    // a button are covered by the local pending states in those components.
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = (event.target as HTMLElement | null)?.closest("a");
      if (!target) return;
      const href = target.getAttribute("href");
      if (!href || !href.startsWith("/") || href.startsWith("//")) return;
      if (target.getAttribute("target") === "_blank") return;
      if (href.split("?")[0] === pathname) return;
      setPhase("loading");
    };

    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [pathname]);

  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none fixed inset-x-0 top-0 z-[95] h-[2px] transition-opacity duration-300",
        phase === "idle" ? "opacity-0" : "opacity-100",
      )}
    >
      <div
        className={cn(
          "snigdho-bar h-full origin-left bg-white mix-blend-difference ease-out",
          phase === "loading" && "snigdho-bar-loading",
          phase === "done" && "snigdho-bar-done",
        )}
      />
    </div>
  );
}
