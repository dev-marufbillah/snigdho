"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

/**
 * Storefront error boundary.
 *
 * Without it a single thrown exception in a server component made Next answer with the bare
 * "Application error: a server-side exception has occurred" page — no header, no way back, and
 * only an opaque digest for the shopper. This keeps the visit recoverable: an apology, a retry,
 * and the two links people actually need.
 */
export default function StoreError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  /*
   * Most of these "hiccups" are not bugs at all: they are a tab left open while a new production
   * deploy went live. The old page then asks for a JavaScript chunk that belonged to the previous
   * build, Vercel answers 404, and the client router throws — the shopper sees an error page for
   * something a plain reload fixes. So the boundary heals itself when the failure is a chunk/import
   * error, once per session (the flag stops a reload loop if the asset really is gone).
   */
  const [healing, setHealing] = useState(false);

  useEffect(() => {
    const message = `${error.name} ${error.message}`;
    const isChunkFailure =
      /ChunkLoadError|Loading chunk|dynamically imported module|Importing a module script failed|Failed to fetch/i.test(
        message,
      );
    if (!isChunkFailure) return;

    const key = "snigdho:chunk-heal";
    try {
      if (sessionStorage.getItem(key) === "1") return;
      sessionStorage.setItem(key, "1");
    } catch {
      /* Private mode — heal anyway; the reload lands on fresh assets. */
    }
    setHealing(true);
    window.location.reload();
  }, [error]);

  useEffect(() => {
    // Surfaced in the browser console + Vercel function logs, without leaking it to the shopper.
    console.error("[storefront]", error);
  }, [error]);

  return (
    <div className="flex min-h-[100svh] flex-col items-center justify-center bg-ivory px-6 text-center">
      <p className="text-[11px] font-medium uppercase tracking-[0.32em] text-brown">A hiccup</p>
      <h1 className="mt-4 max-w-2xl font-serif text-[clamp(2rem,6vw,3.6rem)] leading-[1.05]">
        Something went wrong on our side
      </h1>
      <p className="mt-5 max-w-md text-sm leading-relaxed text-muted">
        This page could not be loaded just now. Nothing you did caused it — please try again, or
        reach us and we will help straight away.
      </p>
      <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex h-11 items-center justify-center bg-ink px-7 text-[11px] uppercase tracking-[0.18em] text-ivory transition-colors hover:bg-brown"
        >
          {healing ? "Reloading…" : "Try again"}
        </button>
        <Link
          href="/"
          className="inline-flex h-11 items-center justify-center border border-ink/25 px-7 text-[11px] uppercase tracking-[0.18em] text-ink transition-colors hover:border-ink"
        >
          Return home
        </Link>
      </div>
      <div className="mt-10 flex flex-wrap items-center justify-center gap-5 text-[11px] uppercase tracking-[0.16em] text-muted">
        <Link href="/shop" className="hover:text-ink">Shop</Link>
        <Link href="/track-order" className="hover:text-ink">Track order</Link>
        <Link href="/contact" className="hover:text-ink">Contact</Link>
      </div>
      {error.digest ? (
        <p className="mt-10 text-[10px] uppercase tracking-[0.18em] text-muted/70">Reference {error.digest}</p>
      ) : null}
    </div>
  );
}
