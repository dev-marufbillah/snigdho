"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Archive, Check, Loader2, Mail, MailOpen, Reply, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { cn, formatDate } from "@/lib/utils";

type Status = "new" | "read" | "replied" | "closed";

interface Reply {
  subject: string;
  body: string;
  to: string;
  sentAt: string;
}

interface Message {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  status: Status;
  /** "emailed · failed: …" — what happened when we tried to notify the shop and customer. */
  deliveryNote?: string;
  replies: Reply[];
  createdAt: string;
}

const TABS: { value: Status | "all"; label: string }[] = [
  { value: "new", label: "New" },
  { value: "read", label: "Read" },
  { value: "replied", label: "Replied" },
  { value: "closed", label: "Closed" },
  { value: "all", label: "All" },
];

const TONE: Record<Status, string> = {
  new: "bg-brown text-ivory",
  read: "bg-beige text-ink-soft",
  replied: "bg-emerald-50 text-emerald-800",
  closed: "bg-line/60 text-muted",
};

/**
 * Contact inbox.
 *
 * Enquiries used to be written to Mongo and never surface anywhere — this is where they
 * are read, answered (the reply is emailed to the customer) and filed.
 */
export function MessagesTable() {
  const router = useRouter();
  const [tab, setTab] = useState<Status | "all">("new");
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<Message[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (tab !== "all") params.set("status", tab);
      if (query.trim()) params.set("q", query.trim());
      const res = await fetch(`/api/admin/messages?${params.toString()}`);
      const json = (await res.json()) as { ok: boolean; data?: { items: Message[]; unread: number } };
      if (!json.ok || !json.data) throw new Error("Could not load messages.");
      setItems(json.data.items);
      setUnread(json.data.unread);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load messages.");
    } finally {
      setLoading(false);
    }
  }, [tab, query]);

  useEffect(() => {
    const timer = setTimeout(load, query ? 300 : 0);
    return () => clearTimeout(timer);
  }, [load, query]);

  const active = items.find((item) => item._id === activeId) ?? null;

  async function open(message: Message) {
    setActiveId(message._id);
    setReply("");
    // Opening a message is what "read" means — otherwise the pill lies until a reload.
    if (message.status === "new") {
      setActiveId(message._id);
      await setStatus(message._id, "read");
    }
  }

  async function setStatus(id: string, status: Status) {
    setItems((prev) => prev.map((item) => (item._id === id ? { ...item, status } : item)));
    await fetch(`/api/admin/messages/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (status === "read") setUnread((n) => Math.max(0, n - 1));
    router.refresh();
  }

  async function remove(id: string) {
    setItems((prev) => prev.filter((item) => item._id !== id));
    setActiveId(null);
    await fetch(`/api/admin/messages/${id}`, { method: "DELETE" });
    toast.success("Message deleted.");
    router.refresh();
  }

  async function send() {
    if (!active || reply.trim().length < 5) return;
    setSending(true);
    try {
      const res = await fetch(`/api/admin/messages/${active._id}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reply }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!json.ok) throw new Error(json.error ?? "Could not send the reply.");
      toast.success(`Reply sent to ${active.email}.`);
      setReply("");
      await load();
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not send the reply.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
      {/* ── List ── */}
      <div className="border border-line bg-white/70">
        <div className="flex flex-wrap gap-1 border-b border-line p-2">
          {TABS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => {
                setTab(option.value);
                setActiveId(null);
              }}
              className={cn(
                "px-2.5 py-1.5 text-[10.5px] uppercase tracking-[0.1em] transition-colors",
                tab === option.value ? "bg-ink text-ivory" : "text-ink-soft hover:bg-beige/60",
              )}
            >
              {option.label}
              {option.value === "new" && unread > 0 ? ` (${unread})` : ""}
            </button>
          ))}
        </div>

        <div className="border-b border-line p-2">
          <div className="flex items-center gap-2 border border-line bg-white px-2">
            <Search size={13} className="text-muted" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search name, email, subject…"
              className="w-full bg-transparent py-1.5 text-[12px] focus:outline-none"
            />
          </div>
        </div>

        <div className="max-h-[70vh] overflow-y-auto">
          {loading ? (
            <p className="flex items-center gap-2 p-4 text-[12px] text-muted">
              <Loader2 size={13} className="animate-spin" /> Loading…
            </p>
          ) : items.length === 0 ? (
            <p className="p-5 text-[12.5px] text-muted">Nothing here. New enquiries will appear in this list.</p>
          ) : (
            <ul>
              {items.map((message) => (
                <li key={message._id}>
                  <button
                    type="button"
                    onClick={() => open(message)}
                    className={cn(
                      "flex w-full flex-col gap-1 border-b border-line/60 p-3 text-left transition-colors",
                      activeId === message._id ? "bg-beige/70" : "hover:bg-[#faf8f4]",
                    )}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-[12.5px] font-medium text-ink">{message.name}</span>
                      <span className={cn("shrink-0 px-1.5 py-0.5 text-[8.5px] uppercase tracking-[0.1em]", TONE[message.status])}>
                        {message.status}
                      </span>
                    </span>
                    <span className="truncate text-[11.5px] text-ink-soft">{message.subject}</span>
                    <span className="flex items-center justify-between gap-2 text-[10.5px] text-muted">
                      <span className="truncate">{message.email}</span>
                      <span className="shrink-0">{formatDate(message.createdAt)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* ── Detail ── */}
      <div className="border border-line bg-white/70">
        {!active ? (
          <div className="flex h-full min-h-[20rem] flex-col items-center justify-center gap-2 p-8 text-center">
            <Mail size={22} strokeWidth={1.2} className="text-muted" />
            <p className="font-serif text-lg text-ink">Pick a message</p>
            <p className="max-w-xs text-[12px] leading-relaxed text-muted">
              Every enquiry from the contact form lands here. Open one to read it, reply by email, or close it.
            </p>
          </div>
        ) : (
          <div className="flex h-full flex-col">
            <header className="border-b border-line p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="font-serif text-[17px] leading-tight text-ink">{active.subject}</h2>
                  <p className="mt-1 text-[12px] text-ink-soft">
                    {active.name} · <a href={`mailto:${active.email}`} className="text-brown hover:underline">{active.email}</a>
                    {active.phone ? ` · ${active.phone}` : ""}
                  </p>
                  <p className="text-[10.5px] text-muted">{new Date(active.createdAt).toLocaleString()}</p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    title="Mark read"
                    aria-label="Mark read"
                    onClick={() => setStatus(active._id, "read")}
                    className="p-2 text-muted hover:text-ink"
                  >
                    <MailOpen size={15} />
                  </button>
                  <button
                    type="button"
                    title="Close enquiry"
                    aria-label="Close enquiry"
                    onClick={() => setStatus(active._id, "closed")}
                    className="p-2 text-muted hover:text-ink"
                  >
                    <Archive size={15} />
                  </button>
                  <button
                    type="button"
                    title="Delete"
                    aria-label="Delete"
                    onClick={() => remove(active._id)}
                    className="p-2 text-muted hover:text-red-700"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </header>

            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              <div className="border border-line bg-[#faf8f4] p-3">
                <p className="mb-1 text-[9.5px] uppercase tracking-[0.12em] text-muted">Their message</p>
                <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-ink-soft">{active.message}</p>
              </div>

              {active.deliveryNote ? (
                <p
                  className={cn(
                    "border-l-2 px-3 py-2 text-[10.5px] leading-relaxed",
                    active.deliveryNote.includes("failed")
                      ? "border-amber-500 bg-amber-50/60 text-amber-900"
                      : "border-emerald-500 bg-emerald-50/60 text-emerald-900",
                  )}
                >
                  Mail delivery — {active.deliveryNote}
                </p>
              ) : null}

              {active.replies.length ? (
                <div className="space-y-2">
                  {active.replies.map((sent, index) => (
                    <div key={index} className="border-l-2 border-brown bg-beige/40 p-3">
                      <p className="mb-1 flex items-center gap-1.5 text-[9.5px] uppercase tracking-[0.12em] text-muted">
                        <Reply size={10} /> Replied to {sent.to} · {new Date(sent.sentAt).toLocaleString()}
                      </p>
                      <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-ink-soft">{sent.body}</p>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="border-t border-line p-3">
              <label htmlFor="reply" className="mb-1.5 block text-[9.5px] uppercase tracking-[0.12em] text-muted">
                Reply by email (goes to {active.email})
              </label>
              <textarea
                id="reply"
                rows={4}
                value={reply}
                onChange={(event) => setReply(event.target.value)}
                placeholder="Write your answer — it is emailed to the customer and saved on this message."
                className="w-full border border-line bg-white px-2.5 py-2 text-[12.5px] focus:border-brown focus:outline-none"
              />
              <div className="mt-2 flex items-center justify-between gap-2">
                <p className="text-[10.5px] text-muted">
                  Sent through RESEND_API_KEY, SMTP_HOST or the keyless FormSubmit relay.
                </p>
                <button
                  type="button"
                  onClick={send}
                  disabled={sending || reply.trim().length < 5}
                  className="flex items-center gap-1.5 bg-ink px-4 py-2 text-[11px] uppercase tracking-[0.12em] text-ivory disabled:opacity-40"
                >
                  {sending ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
                  Send reply
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
