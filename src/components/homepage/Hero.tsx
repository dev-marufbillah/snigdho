"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useCallback } from "react";
import { ArrowRight, Mouse } from "lucide-react";
import { cn } from "@/lib/utils";
import type { HeroSlideData } from "@/types";

const FALLBACK: HeroSlideData = {
  _id: "fallback",
  eyebrow: "Winter Collection 2026",
  heading: "Elegance\nin Every\nLayer",
  description:
    "Discover our curated selection of cozy sweaters, elegant coats,\nand timeless accessories. Perfect for the cooler seasons.",
  buttonText: "Shop Collection",
  buttonUrl: "/shop",
  desktopImage: "/images/hero-1.jpg",
  align: "right",
};

/**
 * Homepage hero.
 *
 * Layout contract:
 *  - Desktop (lg+): 50/50 split. Copy is confined to the left half and the photo to
 *    the right half, so type can never sit on top of the model. Slide indicators live
 *    at the far right edge, in the ivory gutter *outside* the photo.
 *  - Mobile (< lg): stacked. Editing copy sits on clean ivory above the photo, and the
 *    photo panel below uses a bottom gradient with the CTA over a soft ivory band —
 *    the model's face is never covered.
 *  - The site header is transparent over the hero (the home page renders its own
 *    header), so the ivory field runs from the very top of the viewport.
 */
export function Hero({ slides }: { slides: HeroSlideData[] }) {
  const data = slides.length ? slides : [FALLBACK];
  const [index, setIndex] = useState(0);
  const active = data[index] ?? data[0]!;

  const next = useCallback(() => {
    setIndex((i) => (i + 1) % data.length);
  }, [data.length]);

  useEffect(() => {
    if (data.length < 2) return;
    const timer = setInterval(next, 7500);
    return () => clearInterval(timer);
  }, [next, data.length]);

  const lines = active.heading.split("\n");

  const indicators = data.length > 1 ? (
    <div
      className="absolute right-0 top-1/2 z-20 hidden w-[3.25rem] -translate-y-1/2 flex-col items-center gap-4 md:flex xl:w-14"
      aria-label="Slides"
    >
      {data.map((slide, i) => (
        <button
          key={slide._id}
          type="button"
          onClick={() => setIndex(i)}
          aria-label={`Go to slide ${i + 1}`}
          aria-current={i === index}
          className="group flex flex-col items-center gap-1.5 py-1"
        >
          <span
            className={cn(
              "text-[11px] tabular-nums tracking-[0.1em] transition-colors",
              i === index ? "text-ink" : "text-ink/35 group-hover:text-ink/70",
            )}
          >
            {String(i + 1).padStart(2, "0")}
          </span>
          <span
            className={cn(
              "w-px transition-all duration-500",
              i === index ? "h-6 bg-ink" : "h-0 bg-transparent",
            )}
          />
        </button>
      ))}
    </div>
  ) : null;

  return (
    <section
      aria-label="Featured collection"
      className="relative w-full overflow-hidden bg-[#efe7da]"
    >
      {/* ───────────────────────── Desktop (lg+) ───────────────────────── */}
      <div className="relative hidden lg:flex lg:min-h-[100svh]">
        {/* Photo panel — right 50% */}
        <div className="absolute inset-y-0 right-0 flex w-1/2 justify-end pr-[3.25rem] xl:pr-14" data-hero-3d>
          {/*
            The photo drifts a touch slower than the page (0.07 — more reads as a gimmick) AND, inside
            it, a hair against the cursor (`hero-3d-layer`, driven by Tilt3D). Two elements on purpose:
            the parallax owns this one, the pointer camera owns the inner one, so neither cancels the
            other's transform.
          */}
          <div className="relative h-full w-full" data-parallax="0.07">
          {/* An ivory plane sitting behind the photo, drifting the opposite way — the thing that
              makes the panel read as depth rather than a flat picture. */}
          <div className="hero-3d-plane pointer-events-none absolute inset-y-8 left-8 right-4 border border-ink/10 bg-[#f4eee4]" aria-hidden />
          <div className="hero-3d-layer absolute inset-0">
          {data.map((slide, i) => (
            <div
              key={slide._id}
              /* `mask-reveal` is the Longines move: the photo is uncovered from the bottom up
                 rather than cross-fading in, so each slide change feels like a curtain lifting. */
              className={cn(
                "absolute inset-0 transition-opacity duration-300",
                i === index ? "opacity-100 mask-reveal" : "opacity-0",
              )}
              aria-hidden={i !== index}
            >
              {/* Inner wrapper owns the slow ken-burns breathe; outer owns the mask + hero camera. */}
              <div className={cn("relative h-full w-full", i === index && "ken-burns")}>
                <Image
                  src={slide.desktopImage}
                  alt={slide.heading.replace(/\n/g, " ")}
                  fill
                  priority={i === 0}
                  sizes="50vw"
                  className="object-cover object-[center_15%]"
                />
              </div>
            </div>
          ))}
          {/* Soft seam so the photo melts into the ivory panel */}
          <div className="pointer-events-none absolute inset-y-0 left-0 w-20 bg-gradient-to-r from-[#efe7da] via-[#efe7da]/45 to-transparent" />
          </div>

          {/* A printed caption rail that floats on its own plane — the one element that visibly
              separates from the photo as the cursor moves. */}
          <div className="hero-3d-badge pointer-events-none absolute bottom-14 left-10 z-10 hidden xl:block">
            <div className="border border-ink/15 bg-ivory/70 px-4 py-3 backdrop-blur-[2px]">
              <p className="text-[9px] uppercase tracking-[0.34em] text-ink-soft/80">The Winter Edit</p>
              <p className="mt-1 font-serif text-[15px] text-[#191512]">Layers, considered.</p>
            </div>
          </div>
          </div>
        </div>

        {/* Copy column — left half only, hugging the left gutter */}
        {/* Left column: a reserved brand runway above, the slide copy below.
            Everything is anchored to the top so the slide text can NEVER ride up
            under the fixed header logo, whatever the headline height. */}
        <div className="relative z-10 flex w-1/2 flex-col pr-8 pl-[max(3rem,calc((100vw-95rem)/2+5rem))] xl:pr-14">
          <div className="flex shrink-0 items-end gap-3 pt-[148px]">
            <span className="font-serif text-[15px] tracking-[0.2em] text-[#191512]">SNIGDHO</span>
            <span className="mb-1 h-px w-8 bg-ink/30" aria-hidden />
            <span className="mb-[5px] text-[8px] font-medium uppercase tracking-[0.3em] text-ink-soft/80">
              Fashion
            </span>
          </div>

          <div
            key={active._id}
            className="animate-fade-up flex max-w-[34rem] flex-1 flex-col justify-center pb-[max(4rem,10vh)] pt-7"
          >
            <div className="flex items-center gap-3">
              {/* The rule draws itself left-to-right as the copy appears — Longines' signature detail. */}
              <span className="rule-draw-grow h-px w-10 bg-ink/40" aria-hidden />
              <span className="text-[10.5px] font-medium uppercase tracking-[0.32em] text-ink-soft">
                {active.eyebrow}
              </span>
            </div>

            <h1 className="mt-7 font-serif text-[clamp(3rem,6.5vw,6.4rem)] font-normal leading-[0.94] tracking-[-0.02em] text-[#191512]">
              {/*
                Each word rises out of its own line box, 60 ms apart, so a new slide reads as if it
                is being written. Keyed on the slide id, so switching slides replays it.
              */}
              {lines.map((line, i) => (
                <span key={`${active._id}-${i}`} className="block">
                  {line.split(" ").map((word, w) => (
                    <span key={`${word}-${w}`} className="word-rise">
                      <span style={{ animationDelay: `${i * 220 + w * 60}ms` }}>
                        {word}
                        {w < line.split(" ").length - 1 ? "\u00A0" : ""}
                      </span>
                    </span>
                  ))}
                </span>
              ))}
            </h1>

            {active.description ? (
              <p className="mt-7 max-w-[30rem] text-[14.5px] leading-[1.8] text-[#3f3a34]">
                {active.description.replace(/\s*\n\s*/g, " ")}
              </p>
            ) : null}

            <Link
              href={active.buttonUrl}
              className="group mt-10 inline-flex h-[54px] items-center justify-between gap-10 bg-[#3d2a1f] pl-8 pr-5 text-[11.5px] font-medium uppercase tracking-[0.18em] text-ivory transition-colors duration-300 hover:bg-[#241812]"
            >
              {active.buttonText}
              <ArrowRight
                size={16}
                strokeWidth={1.6}
                className="transition-transform duration-300 group-hover:translate-x-1"
              />
            </Link>

            <div className="mt-14 flex items-center gap-4 text-[10.5px] uppercase tracking-[0.22em] text-ink-soft/75">
              <span className="flex h-8 w-5 items-start justify-center rounded-full border border-ink/30 p-1">
                <Mouse size={11} strokeWidth={1.5} className="animate-bounce" />
              </span>
              Scroll Down
            </div>
          </div>
        </div>

        {indicators}
      </div>

      {/* ───────────────────────── Mobile / tablet (< lg) ───────────────────────── */}
      {/* Image first and full-width, then the copy on clean ivory beneath it. */}
      <div className="lg:hidden">
        {/* No cursor on a phone, so the depth here comes from the scroll: the photo drifts against the
            page while the copy slides over it. */}
        <div className="relative h-[62svh] min-h-[380px] w-full overflow-hidden">
          <div className="absolute inset-0" data-parallax="0.06" data-scroll-zoom>
          {data.map((slide, i) => (
            <div
              key={`${slide._id}-m`}
              className={cn(
                "absolute inset-0 transition-opacity duration-300",
                i === index ? "opacity-100 mask-reveal" : "opacity-0",
              )}
              aria-hidden={i !== index}
            >
              <div className={cn("relative h-full w-full", i === index && "ken-burns")}>
                <Image
                  src={slide.desktopImage}
                  alt={slide.heading.replace(/\n/g, " ")}
                  fill
                  priority={i === 0}
                  sizes="100vw"
                  className="object-cover object-[center_14%]"
                />
              </div>
            </div>
          ))}
          </div>
          {/* Soft seam into the ivory copy block below */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#efe7da] to-transparent" />

          {data.length > 1 ? (
            <div className="absolute bottom-4 right-5 flex items-center gap-2" aria-label="Slides">
              {data.map((slide, i) => (
                <button
                  key={`${slide._id}-dot`}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`Go to slide ${i + 1}`}
                  aria-current={i === index}
                  className={cn(
                    "h-px transition-all duration-300",
                    i === index ? "w-6 bg-ink" : "w-3 bg-ink/35",
                  )}
                />
              ))}
            </div>
          ) : null}
        </div>

        <div className="px-6 pb-10 pt-8 sm:px-8">
          <div key={active._id} className="animate-fade-up">
            <div className="flex items-center gap-2.5">
              <span className="h-px w-6 bg-ink/40" aria-hidden />
              <span className="text-[9.5px] font-medium uppercase tracking-[0.26em] text-ink-soft">
                {active.eyebrow}
              </span>
              <span className="h-px w-6 bg-ink/40" aria-hidden />
            </div>

            <h1 className="mt-4 font-serif text-[clamp(2.4rem,10vw,3.5rem)] font-normal leading-[0.96] tracking-[-0.02em] text-[#191512]">
              {lines.map((line, i) => (
                <span key={`${active._id}-m-${i}`} className="block">
                  {line}
                </span>
              ))}
            </h1>

            {active.description ? (
              <p className="mt-4 max-w-[30rem] text-[13.5px] leading-[1.7] text-[#3f3a34]">
                {active.description.replace(/\s*\n\s*/g, " ")}
              </p>
            ) : null}

            <Link
              href={active.buttonUrl}
              className="group mt-6 inline-flex h-12 items-center justify-between gap-8 bg-[#3d2a1f] pl-6 pr-4 text-[11px] font-medium uppercase tracking-[0.18em] text-ivory active:bg-[#241812]"
            >
              {active.buttonText}
              <ArrowRight size={15} strokeWidth={1.6} />
            </Link>

            <div className="mt-9 flex items-center gap-3 text-[9.5px] uppercase tracking-[0.22em] text-ink-soft/70">
              <span className="flex h-7 w-[18px] items-start justify-center rounded-full border border-ink/30 p-1">
                <Mouse size={9} strokeWidth={1.5} className="animate-bounce" />
              </span>
              Scroll Down
            </div>
          </div>
        </div>
      </div>

    </section>
  );
}
