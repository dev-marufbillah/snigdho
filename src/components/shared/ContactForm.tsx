"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Field, inputClass, Button } from "@/components/ui";

/**
 * Contact form. Persists enquiries to the newsletter-style collection via
 * /api/contact so no message is lost while email delivery is not configured.
 */
export function ContactForm() {
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "", subject: "", message: "" });

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!json.ok) throw new Error(json.error ?? "Could not send your message.");
      setSent(true);
      setForm({ name: "", email: "", phone: "", subject: "", message: "" });
      toast.success("Message received. We will reply within one working day.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not send your message.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="border border-line bg-white/50 p-6">
      <h2 className="font-serif text-xl">Send a message</h2>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Field label="Your name" htmlFor="c-name">
          <input id="c-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} />
        </Field>
        <Field label="Email" htmlFor="c-email">
          <input id="c-email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputClass} />
        </Field>
        <Field label="Phone (optional)" htmlFor="c-phone">
          <input id="c-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputClass} />
        </Field>
        <Field label="Subject" htmlFor="c-subject">
          <input id="c-subject" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className={inputClass} />
        </Field>
        <Field label="Message" htmlFor="c-message" className="sm:col-span-2">
          <textarea id="c-message" required rows={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className={inputClass} />
        </Field>
      </div>
      <Button type="submit" disabled={loading} className="mt-5">
        {loading ? <><Loader2 size={15} className="animate-spin" /> Sending…</> : sent ? "Send another message" : "Send message"}
      </Button>
      <p className="mt-3 text-[10.5px] leading-relaxed text-muted">
        We store your message securely and never share your details.
      </p>
    </form>
  );
}
