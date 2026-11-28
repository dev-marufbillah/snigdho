"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import type { InboxItem } from "@/services/notifications";

/**
 * Header bell with an unread badge. It polls lightly while the tab is visible so a
 * status change made in the admin panel shows up without a manual refresh.
 */
export function NotificationBell({ initialUnread = 0 }: { initialUnread?: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(initialUnread);
  const [items, setItems] = useState<InboxItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  async function load() {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as { data?: { items: InboxItem[]; unread: number } };
      setItems(json.data?.items ?? []);
      setUnread(json.data?.unread ?? 0);
      setLoaded(true);
    } catch {
      /* offline — keep the last known state */
    }
  }

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") void load();
    };
    onVisible();
    const timer = setInterval(onVisible, 45000);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  async function markAllRead() {
    setItems((current) => current.map((item) => ({ ...item, read: true })));
    setUnread(0);
    await fetch("/api/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: "{}" }).catch(
      () => undefined,
    );
    router.refresh();
  }

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => {
          setOpen((value) => !value);
          if (!open) void load();
        }}
        className="relative p-2 text-ink transition-colors hover:text-brown"
      >
        <Bell size={18} strokeWidth={1.5} />
        {unread > 0 ? (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brown-dark px-1 text-[9px] font-semibold text-ivory">
            {unread > 9 ? "9+" : unread}
          </span>
        ) : null}
      </button>

      <div
        className={cn(
          "absolute right-0 top-full w-[min(22rem,calc(100vw-2.5rem))] pt-2 transition-all duration-200",
          open ? "pointer-events-auto translate-y-0 opacity-100" : "pointer-events-none -translate-y-1 opacity-0",
        )}
        role="menu"
      >
        <div className="border border-line bg-ivory shadow-[0_18px_50px_-24px_rgba(28,25,23,0.45)]">
          <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
            <p className="text-[9.5px] font-medium uppercase tracking-[0.2em] text-muted">Notifications</p>
            <button
              type="button"
              onClick={markAllRead}
              disabled={!unread}
              className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.1em] text-brown disabled:opacity-40"
            >
              <CheckCheck size={11} /> Read all
            </button>
          </div>

          <div className="max-h-80 overflow-y-auto">
            {items.length ? (
              <ul className="divide-y divide-line/70">
                {items.slice(0, 6).map((item) => (
                  <li key={item._id} className={cn(!item.read && "bg-beige/30")}>
                    <Link
                      href={item.href ?? "/account/notifications"}
                      onClick={() => setOpen(false)}
                      className="block px-4 py-3 transition-colors hover:bg-beige/50"
                    >
                      <div className="flex items-center gap-2">
                        <p className="text-[12px] font-medium text-ink">{item.title}</p>
                        {!item.read ? <span className="h-1.5 w-1.5 rounded-full bg-brown" /> : null}
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-relaxed text-muted">{item.message}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-4 py-8 text-center text-[12px] text-muted">
                {loaded ? "No notifications yet." : "Loading…"}
              </p>
            )}
          </div>

          <Link
            href="/account/notifications"
            onClick={() => setOpen(false)}
            className="block border-t border-line px-4 py-2.5 text-center text-[10.5px] uppercase tracking-[0.14em] text-brown hover:text-ink"
          >
            View all notifications
          </Link>
        </div>
      </div>
    </div>
  );
}
