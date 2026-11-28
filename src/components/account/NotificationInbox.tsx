"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, Check, CheckCheck, Loader2, Package, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { InboxItem } from "@/services/notifications";

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/** The customer's notification inbox: read, mark all read, clear. */
export function NotificationInbox({ items: initial }: { items: InboxItem[] }) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);

  const unread = items.filter((item) => !item.read).length;

  async function markRead(id: string) {
    const target = items.find((item) => item._id === id);
    if (!target || target.read) return;
    setItems((current) => current.map((item) => (item._id === id ? { ...item, read: true } : item)));
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    }).catch(() => undefined);
    router.refresh();
  }

  async function markAllRead() {
    setBusy("all");
    setItems((current) => current.map((item) => ({ ...item, read: true })));
    await fetch("/api/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: "{}" }).catch(
      () => undefined,
    );
    setBusy(null);
    toast.success("All notifications marked as read.");
    router.refresh();
  }

  async function clearAll() {
    setBusy("clear");
    const res = await fetch("/api/notifications", { method: "DELETE" });
    setBusy(null);
    if (!res.ok) {
      toast.error("Could not clear notifications.");
      return;
    }
    setItems([]);
    toast.success("Inbox cleared.");
    router.refresh();
  }

  if (!items.length) {
    return (
      <div className="border border-dashed border-line px-6 py-16 text-center">
        <Bell size={22} className="mx-auto text-muted" strokeWidth={1.4} />
        <p className="mt-3 font-serif text-lg">Nothing here yet</p>
        <p className="mx-auto mt-2 max-w-sm text-[12.5px] leading-relaxed text-muted">
          When you place an order — or when we confirm, pack and ship it — the update appears here.
        </p>
        <Link
          href="/categories"
          className="mt-6 inline-flex h-11 items-center border border-line px-6 text-[11px] uppercase tracking-[0.14em] hover:border-ink"
        >
          Start shopping
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[11.5px] text-muted">
          {items.length} {items.length === 1 ? "notification" : "notifications"}
          {unread ? ` · ${unread} unread` : ""}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={markAllRead}
            disabled={busy === "all" || !unread}
            className="inline-flex h-9 items-center gap-1.5 border border-line px-3 text-[10.5px] uppercase tracking-[0.12em] text-ink-soft transition-colors hover:border-ink hover:text-ink disabled:opacity-40"
          >
            {busy === "all" ? <Loader2 size={12} className="animate-spin" /> : <CheckCheck size={12} />} Mark all read
          </button>
          <button
            type="button"
            onClick={clearAll}
            disabled={busy === "clear"}
            className="inline-flex h-9 items-center gap-1.5 border border-line px-3 text-[10.5px] uppercase tracking-[0.12em] text-muted transition-colors hover:border-ink hover:text-ink disabled:opacity-40"
          >
            {busy === "clear" ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />} Clear
          </button>
        </div>
      </div>

      <ul className="divide-y divide-line border-y border-line">
        {items.map((item) => (
          <li key={item._id} className={cn("relative flex gap-3 py-4", !item.read && "bg-beige/25")}>
            <span
              className={cn(
                "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                item.read ? "bg-beige text-ink-soft" : "bg-brown-dark text-ivory",
              )}
            >
              <Package size={14} strokeWidth={1.6} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[13px] font-medium text-ink">{item.title}</p>
                {!item.read ? <span className="h-1.5 w-1.5 rounded-full bg-brown" aria-label="Unread" /> : null}
                <span className="text-[10.5px] text-muted">{timeAgo(item.createdAt)}</span>
              </div>
              <p className="mt-1 text-[12.5px] leading-relaxed text-ink-soft">{item.message}</p>
              <div className="mt-2 flex flex-wrap items-center gap-4">
                {item.href ? (
                  <Link
                    href={item.href}
                    onClick={() => markRead(item._id)}
                    className="text-[10.5px] uppercase tracking-[0.12em] text-brown underline-offset-2 hover:underline"
                  >
                    View order
                  </Link>
                ) : null}
                {!item.read ? (
                  <button
                    type="button"
                    onClick={() => markRead(item._id)}
                    className="inline-flex items-center gap-1 text-[10.5px] uppercase tracking-[0.12em] text-muted hover:text-ink"
                  >
                    <Check size={11} /> Mark read
                  </button>
                ) : null}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
