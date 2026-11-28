"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { toast } from "sonner";

export function NewsletterForm({
  heading = "Join the Snigdho Circle",
  description = "Early access to new collections and private offers.",
}: {
  heading?: string;
  description?: string;
}) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!json.ok) throw new Error(json.error ?? "Could not subscribe.");
      setDone(true);
      setEmail("");
      toast.success("You're on the list. Welcome to Snigdho.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not subscribe.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
      <span className="eyebrow text-brown">Newsletter</span>
      <h2 className="mt-3 font-serif text-[clamp(1.6rem,3vw,2.4rem)] leading-tight">{heading}</h2>
      <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted">{description}</p>
      <form onSubmit={submit} className="mt-7 flex w-full max-w-md items-center gap-2 border-b border-ink/30 pb-2">
        <label htmlFor="newsletter-email" className="sr-only">
          Email address
        </label>
        <input
          id="newsletter-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="your@email.com"
          className="w-full bg-transparent text-sm outline-none placeholder:text-muted/70"
        />
        <button
          type="submit"
          disabled={loading}
          aria-label="Subscribe"
          className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.18em] text-brown disabled:opacity-50"
        >
          {done ? "Subscribed" : loading ? "Sending…" : "Subscribe"}
          <ArrowRight size={14} strokeWidth={1.6} />
        </button>
      </form>
    </div>
  );
}
