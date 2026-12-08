"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard, Package, FolderTree, Sparkles, ShoppingCart, Users, Ticket,
  LayoutTemplate, LayoutGrid, Image as ImageIcon, Navigation, FileText, Star, Mail, Truck,
  Settings, ShieldCheck, ScrollText, Menu, X, LogOut, ChevronRight, Store, PanelBottom, Quote,
  MessageSquare, BookOpen,
} from "lucide-react";
import { Logo } from "@/components/shared/Logo";
import { cn } from "@/lib/utils";
import type { Permission } from "@/lib/permissions";
import { roleLabel } from "@/lib/permissions";
import type { AdminRole } from "@/models";

interface NavEntry {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  permission: Permission;
  group: string;
}

const NAV: NavEntry[] = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard, permission: "dashboard:view", group: "Overview" },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart, permission: "orders:read", group: "Commerce" },
  { href: "/admin/products", label: "Products", icon: Package, permission: "products:read", group: "Commerce" },
  { href: "/admin/categories", label: "Categories", icon: FolderTree, permission: "categories:read", group: "Commerce" },
  { href: "/admin/categories/browser", label: "Category browser", icon: LayoutGrid, permission: "categories:read", group: "Commerce" },
  { href: "/admin/collections", label: "Collections", icon: Sparkles, permission: "categories:read", group: "Commerce" },
  { href: "/admin/coupons", label: "Coupons", icon: Ticket, permission: "coupons:write", group: "Commerce" },
  { href: "/admin/couriers", label: "Couriers", icon: Truck, permission: "couriers:write", group: "Commerce" },
  { href: "/admin/messages", label: "Messages", icon: MessageSquare, permission: "messages:read", group: "Commerce" },
  { href: "/admin/customers", label: "Customers", icon: Users, permission: "customers:read", group: "Commerce" },
  { href: "/admin/homepage", label: "Homepage", icon: LayoutTemplate, permission: "homepage:write", group: "Content" },
  { href: "/admin/banners", label: "Banners", icon: ImageIcon, permission: "homepage:write", group: "Content" },
  { href: "/admin/navigation", label: "Navigation", icon: Navigation, permission: "navigation:write", group: "Content" },
  { href: "/admin/footer", label: "Footer", icon: PanelBottom, permission: "navigation:write", group: "Content" },
  { href: "/admin/pages", label: "Pages", icon: FileText, permission: "pages:write", group: "Content" },
  { href: "/admin/reviews", label: "Reviews", icon: Star, permission: "reviews:write", group: "Content" },
  { href: "/admin/testimonials", label: "Testimonials", icon: Quote, permission: "content:write", group: "Content" },
  { href: "/admin/newsletter", label: "Newsletter", icon: Mail, permission: "newsletter:read", group: "Content" },

  { href: "/admin/shipping", label: "Shipping", icon: Truck, permission: "shipping:write", group: "Settings" },
  { href: "/admin/settings", label: "Store Settings", icon: Settings, permission: "settings:write", group: "Settings" },
  { href: "/admin/admins", label: "Admin Users", icon: ShieldCheck, permission: "admins:write", group: "Settings" },
  { href: "/admin/activity-logs", label: "Activity Logs", icon: ScrollText, permission: "logs:read", group: "Settings" },
  /* The owner's Bangla manual, one click away from wherever he is working. */
  { href: "/admin/guide", label: "Guide (বাংলা)", icon: BookOpen, permission: "dashboard:view", group: "Settings" },
];

export function AdminShell({
  children,
  role,
  userName,
  userEmail,
  permissions,
}: {
  children: React.ReactNode;
  role: AdminRole;
  userName: string;
  userEmail: string;
  permissions: Permission[];
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const visible = NAV.filter((item) => permissions.includes(item.permission));
  const groups = [...new Set(visible.map((item) => item.group))];

  async function signOut() {
    await fetch("/api/auth/logout?scope=admin", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-ivory/10 px-5">
        <Logo variant="light" compact />
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="text-ivory/60 lg:hidden"
          aria-label="Close menu"
        >
          <X size={18} />
        </button>
      </div>

      {/* `hide-scrollbar` + a bottom pad: the last item used to sit under the profile card. */}
      <nav aria-label="Admin" className="hide-scrollbar flex-1 overflow-y-auto px-3 py-4 pb-20">
        {groups.map((group) => (
          <div key={group} className="mb-5">
            <p className="mb-1.5 px-2 text-[9.5px] font-medium uppercase tracking-[0.22em] text-ivory/35">
              {group}
            </p>
            <ul className="space-y-0.5">
              {visible.filter((item) => item.group === group).map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      {...(item.href === "/admin/guide" ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      onClick={() => setMobileOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-2.5 rounded-sm px-2.5 py-2 text-[12.5px] transition-colors",
                        active
                          ? "bg-ivory/12 text-ivory"
                          : "text-ivory/60 hover:bg-ivory/6 hover:text-ivory/90",
                      )}
                    >
                      <Icon size={15} strokeWidth={1.6} className={active ? "text-ivory" : "text-ivory/45"} />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-ivory/10 p-3">
        <Link
          href="/"
          target="_blank"
          className="mb-2 flex items-center gap-2 rounded-sm px-2.5 py-2 text-[12px] text-ivory/55 transition-colors hover:bg-ivory/6 hover:text-ivory"
        >
          <Store size={14} /> View storefront
        </Link>
        <div className="rounded-sm bg-ivory/6 p-2.5">
          <p className="truncate text-[12px] font-medium text-ivory">{userName}</p>
          <p className="truncate text-[10.5px] text-ivory/45">{userEmail}</p>
          <div className="mt-2 flex items-center justify-between">
            <span className="rounded-full bg-ivory/10 px-2 py-0.5 text-[9px] uppercase tracking-[0.14em] text-ivory/70">
              {roleLabel(role)}
            </span>
            <button
              type="button"
              onClick={signOut}
              className="flex items-center gap-1 text-[10.5px] text-ivory/55 transition-colors hover:text-ivory"
            >
              <LogOut size={11} /> Sign out
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f3efe8]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 bg-[#1f1b18] lg:block">{sidebar}</aside>

      <div
        className={cn("fixed inset-0 z-50 lg:hidden", mobileOpen ? "pointer-events-auto" : "pointer-events-none")}
        aria-hidden={!mobileOpen}
      >
        <div
          className={cn("absolute inset-0 bg-black/50 transition-opacity", mobileOpen ? "opacity-100" : "opacity-0")}
          onClick={() => setMobileOpen(false)}
        />
        <div
          className={cn(
            "absolute inset-y-0 left-0 w-64 bg-[#1f1b18] transition-transform duration-300",
            mobileOpen ? "translate-x-0" : "-translate-x-full",
          )}
        >
          {sidebar}
        </div>
      </div>

      <div className="lg:pl-60">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-line bg-[#f8f5ef]/95 px-4 backdrop-blur md:px-7">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="text-ink lg:hidden"
              aria-label="Open admin menu"
            >
              <Menu size={20} />
            </button>
            <Breadcrumb pathname={pathname} />
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              target="_blank"
              className="hidden items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-muted hover:text-ink sm:flex"
            >
              Storefront <ChevronRight size={11} />
            </Link>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-[11px] font-medium text-ivory">
              {userName.split(" ").map((p) => p[0]).slice(0, 2).join("")}
            </span>
          </div>
        </header>
        <main className="px-4 py-6 md:px-7 md:py-8">{children}</main>
      </div>
    </div>
  );
}

function Breadcrumb({ pathname }: { pathname: string }) {
  const segments = pathname.split("/").filter(Boolean).slice(1);
  if (!segments.length) return <span className="font-serif text-lg">Dashboard</span>;
  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[12px]">
      <span className="hidden text-muted sm:inline">Admin</span>
      {segments.map((segment, index) => {
        // A raw Mongo id in the breadcrumb eats the whole phone header — show "detail".
        const isId = /^[a-f0-9]{24}$/i.test(segment);
        const label = isId ? "detail" : segment.replace(/-/g, " ");
        const last = index === segments.length - 1;
        if (isId && segments.length > 2) return null;
        return (
          <span key={`${segment}-${index}`} className="flex min-w-0 items-center gap-1.5">
            <ChevronRight size={11} className="shrink-0 text-line" />
            <span className={cn("truncate capitalize", last ? "text-ink" : "text-muted")}>{label}</span>
          </span>
        );
      })}
    </nav>
  );
}
