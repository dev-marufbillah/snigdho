"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, Heart, LayoutDashboard, LogOut, MapPin, Package, User } from "lucide-react";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/account", label: "Overview", icon: LayoutDashboard },
  { href: "/account/orders", label: "My Orders", icon: Package },
  { href: "/account/profile", label: "Profile", icon: User },
  { href: "/account/notifications", label: "Notifications", icon: Bell },
  { href: "/account/addresses", label: "Addresses", icon: MapPin },
  { href: "/wishlist", label: "Wishlist", icon: Heart },
];

export function AccountNav() {
  const pathname = usePathname();
  const router = useRouter();

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <nav aria-label="Account" className="flex flex-col gap-1">
      {LINKS.map((link) => {
        const active = pathname === link.href || (link.href !== "/account" && pathname.startsWith(`${link.href}/`));
        const Icon = link.icon;
        return (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              "flex items-center gap-2.5 border-l-2 py-2.5 pl-3 text-[13px] transition-colors",
              active
                ? "border-brown bg-beige/50 text-ink"
                : "border-transparent text-ink-soft hover:border-line hover:text-ink",
            )}
          >
            <Icon size={15} strokeWidth={1.5} />
            {link.label}
          </Link>
        );
      })}
      <button
        type="button"
        onClick={signOut}
        className="mt-3 flex items-center gap-2.5 border-l-2 border-transparent py-2.5 pl-3 text-left text-[13px] text-muted transition-colors hover:text-red-700"
      >
        <LogOut size={15} strokeWidth={1.5} />
        Sign out
      </button>
    </nav>
  );
}
