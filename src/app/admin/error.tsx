"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

/**
 * Admin error boundary.
 *
 * A crash inside a page used to replace the whole panel with Vercel's bare error page — the
 * sidebar vanished and the only way out was editing the URL. This keeps the admin usable inside
 * the shell: the failure is named, the error is logged, and retry / go-to-dashboard stay one click
 * away. `global-error.tsx` still catches anything thrown by a layout above this file.
 */
export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[admin]", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-xl px-6 py-16">
      <div className="border border-line bg-white p-8 text-center">
        <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-amber-50 text-amber-700">
          <AlertTriangle size={18} />
        </span>
        <h1 className="mt-5 font-serif text-2xl">This screen could not load</h1>
        <p className="mt-3 text-[13px] leading-relaxed text-muted">
          The page hit an error while talking to the database or the API. Your data is untouched —
          retry, and if it keeps failing the reference below points at the exact log line.
        </p>
        {error.message ? (
          <p className="mt-4 break-words border border-line bg-[#faf8f4] px-3 py-2 text-left text-[11.5px] text-ink-soft">
            {error.message}
          </p>
        ) : null}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-10 items-center gap-2 bg-brown px-5 text-[11px] uppercase tracking-[0.16em] text-ivory hover:bg-ink"
          >
            <RefreshCw size={13} /> Try again
          </button>
          <a
            href="/admin/dashboard"
            className="inline-flex h-10 items-center border border-line px-5 text-[11px] uppercase tracking-[0.16em] text-ink hover:border-ink"
          >
            Dashboard
          </a>
        </div>
        {error.digest ? (
          <p className="mt-6 text-[10px] uppercase tracking-[0.18em] text-muted">Reference {error.digest}</p>
        ) : null}
      </div>
    </div>
  );
}
