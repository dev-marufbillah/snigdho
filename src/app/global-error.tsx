"use client";

import { useEffect } from "react";

/**
 * Last-resort boundary: catches a throw in the root layout itself, where `error.tsx` cannot.
 * It has no access to the app's providers, so it renders its own minimal document.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[root]", error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100svh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#f6f2ea",
          color: "#1c1917",
          fontFamily: "ui-serif, Georgia, Cambria, 'Times New Roman', serif",
          textAlign: "center",
          padding: "24px",
        }}
      >
        <p style={{ letterSpacing: "0.32em", fontSize: 11, textTransform: "uppercase", color: "#7b5e46" }}>
          SNIGDHO FASHION
        </p>
        <h1 style={{ fontSize: "clamp(1.8rem, 5vw, 3rem)", margin: "18px 0 0", fontWeight: 400 }}>
          Something went wrong on our side
        </h1>
        <p style={{ maxWidth: 420, fontSize: 14, lineHeight: 1.7, color: "#6b6259", marginTop: 14 }}>
          The page could not be loaded. Please try again — if it keeps happening, message us and we
          will sort it out.
        </p>
        <div style={{ display: "flex", gap: 12, marginTop: 28, flexWrap: "wrap", justifyContent: "center" }}>
          <button
            type="button"
            onClick={reset}
            style={{
              height: 44,
              padding: "0 28px",
              background: "#1c1917",
              color: "#fff",
              border: 0,
              fontSize: 11,
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              cursor: "pointer",
            }}
          >
            Try again
          </button>
          {/* A hard link on purpose: this boundary may render when the router is unusable. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a
            href="/"
            style={{
              height: 44,
              display: "inline-flex",
              alignItems: "center",
              padding: "0 28px",
              border: "1px solid rgba(28,25,23,0.25)",
              color: "#1c1917",
              fontSize: 11,
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              textDecoration: "none",
            }}
          >
            Return home
          </a>
        </div>
        {error.digest ? (
          <p style={{ marginTop: 30, fontSize: 10, letterSpacing: "0.18em", color: "#8b837b" }}>
            Reference {error.digest}
          </p>
        ) : null}
      </body>
    </html>
  );
}
