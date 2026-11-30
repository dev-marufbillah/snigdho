"use client";

import { useEffect, useState } from "react";

/**
 * The storefront shell is static (so pages are served from the edge cache), which
 * means the header cannot know at build time whether the visitor is signed in.
 *
 * This asks the server once per mount, caches the answer in a module-level
 * variable, and lets any mounted component re-render when it resolves. One request
 * per page load, no polling, and it never blocks first paint.
 */
type Listener = () => void;

let signedIn: boolean | null = null;
let inFlight: Promise<void> | null = null;
const listeners = new Set<Listener>();

function notify() {
  listeners.forEach((listener) => listener());
}

function refresh(): Promise<void> {
  if (inFlight) return inFlight;
  inFlight = (async () => {
    try {
      const res = await fetch("/api/auth/session", { cache: "no-store" });
      const json = await res.json();
      signedIn = Boolean(json?.data?.signedIn);
    } catch {
      signedIn = false;
    }
    notify();
  })();
  return inFlight;
}

/** Signed-in state for the current visitor; false until the server answers. */
export function useIsSignedIn(): boolean {
  const [, setTick] = useState(0);

  useEffect(() => {
    const listener = () => setTick((tick) => tick + 1);
    listeners.add(listener);
    if (signedIn === null) void refresh();
    return () => {
      listeners.delete(listener);
    };
  }, []);

  return signedIn ?? false;
}

/** Mount once in the storefront layout; renders nothing. */
export function SessionSync() {
  useIsSignedIn();
  return null;
}
