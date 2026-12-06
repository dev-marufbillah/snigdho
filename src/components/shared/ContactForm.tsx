"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Field, inputClass, Button } from "@/components/ui";

/**
 * Contact form.
 *
 * The enquiry is stored AND emailed: the shop gets it with `reply-to` set to the
 * customer, and the customer gets an acknowledgement quoting their message. If mail is
 * not configured yet the message is still stored, so `delivery` tells the shopper the
 * truth instead of claiming a mail that never left.
 */
export function ContactForm() {
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [delivery, setDelivery] = useState<{ shop: string; customer: string } | null>(null);
  const [form, setForm] = useState({ name: "", email: "", phone: "", subject: "", message: "" });
  /** Errors appear while typing, and always after a failed submit — never only in a toast. */
  const [attempted, setAttempted] = useState(false);

  /** Mirrors the API's rules so a mistake is explained on the form, not by a toast. */
  const problems: Record<string, string> = {};
  if (form.name.trim().length < 2) problems.name = "Please write your name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) problems.email = "Enter a valid email address.";
  if (form.subject.trim().length < 2) problems.subject = "What is this about?";
  if (form.message.trim().length < 10) problems.message = `Please write a little more — ${10 - form.message.trim().length} more character${10 - form.message.trim().length === 1 ? "" : "s"}.`;
  const valid = Object.keys(problems).length === 0;
  const show = (key: keyof typeof form) => (attempted || form[key].trim().length > 0 ? problems[key] : undefined);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!valid) {
      setAttempted(true);
      toast.error("Please check the highlighted fields.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = (await res.json()) as {
        ok: boolean;
        error?: string;
        data?: { delivery?: { shop: string; customer: string } };
      };
      if (!json.ok) throw new Error(json.error ?? "Could not send your message.");
      setSent(true);
      setDelivery(json.data?.delivery ?? null);
      setForm({ name: "", email: "", phone: "", subject: "", message: "" });
      setAttempted(false);
      toast.success(
        json.data?.delivery?.customer === "emailed"
          ? "Message sent. A copy is on its way to your inbox."
          : "Message received. We will reply within one working day.",
      );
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
        <Field label="Your name" htmlFor="c-name" error={show("name")}>
          <input id="c-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} />
        </Field>
        <Field label="Email" htmlFor="c-email" error={show("email")}>
          <input id="c-email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputClass} />
        </Field>
        <Field label="Phone (optional)" htmlFor="c-phone">
          <input id="c-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputClass} />
        </Field>
        <Field label="Subject" htmlFor="c-subject" error={show("subject")}>
          <input id="c-subject" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className={inputClass} />
        </Field>
        <Field label="Message" htmlFor="c-message" className="sm:col-span-2" error={show("message")}>
          <textarea
            id="c-message"
            required
            rows={5}
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            className={inputClass}
            placeholder="Tell us what you need — at least a sentence, please."
          />
        </Field>
      </div>
      <Button type="submit" disabled={loading} className="mt-5">
        {loading ? <><Loader2 size={15} className="animate-spin" /> Sending…</> : sent ? "Send another message" : "Send message"}
      </Button>
      <p className="mt-3 text-[10.5px] leading-relaxed text-muted">
        {sent
          ? delivery?.customer === "emailed"
            ? "Delivered — we have emailed you a copy. We reply within one working day."
            : "Received and saved for the team. We reply within one working day."
          : "Your message goes straight to our team, and we never share your details."}
      </p>
    </form>
  );
}
