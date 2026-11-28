"use client";

/**
 * Where to send someone who must sign in before continuing.
 * Keeps the page they were on so they land back there after logging in.
 */
export function loginHref(nextPath: string): string {
  const next = nextPath.startsWith("/") ? nextPath : "/";
  return `/login?next=${encodeURIComponent(next)}`;
}

/** True when the visitor has a customer session (checked against the API). */
export async function isSignedIn(): Promise<boolean> {
  try {
    const res = await fetch("/api/account", { cache: "no-store" });
    if (res.status === 401) return false;
    return res.ok;
  } catch {
    return false;
  }
}
