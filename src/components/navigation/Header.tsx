"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bell, ChevronDown, Heart, HelpCircle, LayoutDashboard, LogIn, LogOut, MapPin, Menu, Package,
  Search, ShoppingBag, ShieldCheck, Truck, User, UserPlus, X,
} from "lucide-react";
import { Logo } from "@/components/shared/Logo";
import { NavMegaMenu } from "@/components/navigation/NavMegaMenu";
import { MobileNav } from "@/components/navigation/MobileNav";
import { useIsSignedIn, useSessionState } from "@/components/account/SessionSync";
import { SearchPalette } from "@/components/search/SearchPalette";
import { useCartCount, useCart } from "@/store/cart";
import { cn } from "@/lib/utils";
import type { NavLink, NavDropdownCategory, NavDropdownCollection } from "@/types";

/** Human labels for the storefront "Admin panel" badge — the owner's words, not role slugs. */
const STAFF_ROLE_LABELS: Record<string, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  manager: "Manager",
  editor: "Editor",
  order_manager: "Orders",
};

export function Header({
  nav,
  announcement,
  transparent = false,
  isLoggedIn: isLoggedInProp,
  menuCategories = [],
  menuCollections = [],
  unreadNotifications = 0,
  searchOpen: searchOpenProp,
  onSearchOpenChange,
}: {
  nav: NavLink[];
  announcement?: string;
  transparent?: boolean;
  /** Optional server override; by default the client session hook is used. */
  isLoggedIn?: boolean;
  /** Real categories with imagery, used by the Shop mega menu. */
  menuCategories?: NavDropdownCategory[];
  /** Real collections, used by the Collections mega menu. */
  menuCollections?: NavDropdownCollection[];
  /** Unread count for the header bell. */
  unreadNotifications?: number;
  /** Controlled centred search overlay (owned by HeaderWithSearch). */
  searchOpen?: boolean;
  onSearchOpenChange?: (open: boolean) => void;
}) {
  const signedIn = useIsSignedIn();
  const isLoggedIn = isLoggedInProp ?? signedIn;
  /*
   * Staff only. The role comes from the storefront session, which an admin sign-in also writes —
   * so an admin browsing the shop gets a direct "Admin panel" entry on the profile icon instead of
   * having to remember the /admin URL. Shoppers never see it; /admin re-checks the real admin
   * cookie and permission server-side, so this is a shortcut, not a grant.
   */
  const { name: viewerName, role } = useSessionState();
  const isStaff = signedIn && role !== "customer";
  const staffRoleLabel = STAFF_ROLE_LABELS[role] ?? "Staff";
  const pathname = usePathname();
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const navRef = useRef<HTMLElement | null>(null);
  /**
   * Bottom edge of the nav row, in viewport pixels. Every dropdown starts here, so
   * the Shop / Men's / Women's panels all open on the same line — previously each one
   * hung off its own trigger and the shorter label opened ~13px higher, on top of the
   * announcement bar.
   */
  const [menuTop, setMenuTop] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpenState, setSearchOpenState] = useState(false);
  const searchOpen = searchOpenProp ?? searchOpenState;
  const setSearchOpen = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      setSearchOpenState((prev) => {
        const value = typeof next === "function" ? next(prev) : next;
        onSearchOpenChange?.(value);
        return value;
      });
    },
    [onSearchOpenChange],
  );
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const count = useCartCount();
  const openCart = useCart((s) => s.open);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
    setOpenDropdown(null);
    setProfileOpen(false);
  }, [pathname, setSearchOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSearchOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [searchOpen, setSearchOpen]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen || searchOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen, searchOpen]);

  /**
   * Only one overlay may be open at a time. Opening the drawer used to leave the
   * search palette and the account menu behind it, which is what made the mobile
   * header look doubled (two logos, two sets of icons at once).
   */
  const openDrawer = () => {
    setSearchOpen(false);
    closeProfile();
    setOpenDropdown(null);
    setMobileOpen(true);
  };

  /* Escape closes the drawer too — it only knew about search and the account menu. */
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  const closeProfile = () => setProfileOpen(false);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      /*
       * Clear both cookies. An admin sign-in writes a storefront session next to the admin one, and
       * signing out here used to drop only the customer cookie — so the header kept showing the
       * account menu as if still signed in.
       */
      await Promise.all([
        fetch("/api/auth/logout", { method: "POST" }),
        fetch("/api/auth/logout?scope=admin", { method: "POST" }),
      ]);
      closeProfile();
      router.push("/");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  /**
   * Where a dropdown's "View all" row points. Shop browses categories with images;
   * Collections browses curated collections. Anything else falls back to its own URL.
   */
  const browseHref = (item: NavLink) => {
    if (item.url === "/shop") return "/categories";
    return item.url;
  };

  /**
   * Home / About / Contact and other plain links have nothing to expand, so they
   * never open a panel (and never show a chevron).
   */
  useEffect(() => {
    const measure = () => {
      const row = navRef.current;
      if (row) setMenuTop(Math.round(row.getBoundingClientRect().bottom));
    };
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, { passive: true });
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure);
    };
  }, []);

  const hasMenu = (item: NavLink) => {
    if (item.url === "/" || item.url === "/about" || item.url === "/contact") return false;
    return menuKind(item) !== "simple" || Boolean(item.children?.length);
  };

  /**
   * Women shows women's + shared categories, Men shows men's + shared, Shop shows all.
   * Category links are matched by slug so an admin-renamed label still works.
   */
  const categoriesFor = (item: NavLink) => {
    const side = item.url === "/women" ? "women" : item.url === "/men" ? "men" : null;
    const allowed = new Set(
      (item.children ?? [])
        .filter((child) => child.url.startsWith("/categories/"))
        .map((child) => child.url.replace("/categories/", "")),
    );
    return menuCategories.filter((category) => {
      if (side && !(category.section === side || category.section === "both" || !category.section)) return false;
      if (!allowed.size) return true;
      if (allowed.has(category.slug)) return true;
      return (category.children ?? []).some((child) => allowed.has(child.slug));
    });
  };

  /**
   * Which mega-menu a nav item earns. Admin → Navigation can force a shape with
   * `layout`; on "auto" we show image tiles wherever we have imagery.
   */
  const menuKind = (item: NavLink): "shop" | "collections" | "simple" => {
    const forced = item.layout && item.layout !== "auto" ? item.layout : null;
    if (forced === "plain") return "simple";
    if (forced === "mega") {
      if (item.url.includes("collection") && menuCollections.length) return "collections";
      return menuCategories.length ? "shop" : "simple";
    }
    if (forced === "list") return "simple";
    if (item.url === "/shop" && menuCategories.length) return "shop";
    if (item.url === "/women" || item.url === "/men") return menuCategories.length ? "shop" : "simple";
    if (item.url.includes("collection") && menuCollections.length) return "collections";
    return "simple";
  };

  const isActive = (url: string) =>
    url === "/" ? pathname === "/" : pathname.startsWith(url);

  const solid = scrolled || !transparent;

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-all duration-500",
          // While the drawer is open it owns the screen: the bar behind it must not
          // show a second logo or a second set of icons — and it must not paint its own
          // translucent background either. It used to sit at z-50 over the drawer at
          // z-45, so its `bg-ivory/95 backdrop-blur` strip covered the drawer's logo and
          // close button: the drawer's first ~95px looked empty and nothing up there
          // appeared tappable.
          mobileOpen && "pointer-events-none",
          // No `backdrop-blur` while the drawer is open: a backdrop-filter layer over the
          // drawer freezes that strip of the screen in Chromium, so the drawer's logo and
          // close button never painted. Hiding the bar entirely avoids the layer.
          !mobileOpen && solid
            ? "border-b border-line/80 bg-ivory/95 backdrop-blur-md"
            : "border-b border-transparent bg-transparent",
          mobileOpen && "invisible",
        )}
      >
        {announcement && !scrolled ? (
          <div
            className={cn(
              "bg-brown-dark py-2.5 text-center text-[10.5px] uppercase tracking-[0.22em] text-ivory transition-opacity duration-300",
              mobileOpen && "opacity-0",
            )}
          >
            {announcement}
          </div>
        ) : null}

        <div className={cn("container-x transition-opacity duration-300", mobileOpen && "opacity-0")}>
          <div className="flex h-[68px] items-center justify-between gap-4 md:h-[76px]">
            {/* Left: mobile menu + logo */}
            <div className="flex flex-1 items-center gap-3">
              <button
                type="button"
                aria-label="Open menu"
                className="text-ink lg:hidden"
                onClick={openDrawer}
              >
                <Menu size={22} strokeWidth={1.4} />
              </button>
              <Logo className="hidden shrink-0 lg:flex" compact={scrolled} />
            </div>

            <div className="lg:hidden">
              <Logo compact />
            </div>

            {/* Center: nav */}
            {/* Centre nav sits over the ivory half of the hero, not over the photo. */}
            {/* Labels like "Women's Fashion" used to wrap to two lines and push the row
                taller — keep them on one line and let the gap shrink instead. */}
            {/*
              `relative` here (not on each item) is what lets the mega menu hang from one
              shared top edge: the panel used to be positioned against its own trigger,
              which sat at a different height for "Shop" than for "Men's Fashion" — so the
              left shops' panels opened ~13px higher and clipped into the nav bar. All
              panels now start on the same line, under the whole nav row.
            */}
            <nav
              aria-label="Primary"
              ref={navRef}
              className="relative hidden flex-1 items-center justify-center gap-4 pr-[9vw] lg:flex xl:gap-7"
            >
              {nav.map((item) => (
                <div
                  key={item.label}
                  onMouseEnter={() => setOpenDropdown(hasMenu(item) ? item.label : null)}
                  onMouseLeave={() => setOpenDropdown(null)}
                >
                  <Link
                    href={item.url}
                    data-active={isActive(item.url)}
                    className={cn(
                      "link-underline group/nav relative flex items-center whitespace-nowrap py-2 text-[13.5px] font-medium tracking-wide text-ink-soft transition-colors hover:text-ink",
                      isActive(item.url) && "text-ink",
                    )}
                  >
                    {item.label}
                    {hasMenu(item) ? (
                      /*
                        The caret stays out of the way at rest and only appears when the
                        row is hovered or its panel is open — no box, no border, just the
                        thin mark sliding in beside the label. It keeps its own space so
                        the nav never shifts.
                      */
                      <ChevronDown
                        aria-hidden
                        size={12}
                        strokeWidth={1.5}
                        className={cn(
                          // Centred under the word, rising out of the label's baseline.
                          "absolute bottom-[3px] left-1/2 -translate-x-1/2 transition-all duration-300 ease-out",
                          openDropdown === item.label
                            ? "rotate-180 text-ink opacity-100"
                            : "translate-y-1 text-ink-soft opacity-0 group-hover/nav:translate-y-0 group-hover/nav:opacity-100",
                        )}
                      />
                    ) : null}
                  </Link>

                  {hasMenu(item) ? (
                    /*
                      Fixed to the viewport, not to the trigger: every panel then opens
                      on one shared line under the nav row and can never hang off the
                      left/right edge of the screen.
                    */
                    <div
                      style={{ top: menuTop }}
                      className={cn(
                        "fixed inset-x-0 z-50 whitespace-normal px-4 pt-4 transition-all duration-300",
                        openDropdown === item.label
                          ? "pointer-events-auto translate-y-0 opacity-100"
                          : "pointer-events-none -translate-y-1 opacity-0",
                      )}
                    >
                      <div className="flex justify-center">
                      <NavMegaMenu
                        kind={menuKind(item)}
                        categories={categoriesFor(item)}
                        collections={menuCollections}
                        links={item.children ?? []}
                        browseHref={browseHref(item)}
                        onNavigate={() => setOpenDropdown(null)}
                      />
                      </div>
                    </div>
                  ) : null}
                </div>
              ))}
            </nav>

            {/* Right: actions */}
            <div className="flex flex-1 items-center justify-end gap-1 sm:gap-2">
              <button
                type="button"
                aria-label="Search products"
                aria-expanded={searchOpen}
                aria-controls="header-search"
                onClick={() => {
                  // One surface only: never leave the mobile drawer open behind the sheet.
                  setMobileOpen(false);
                  setSearchOpen((v) => !v);
                }}
                className="p-2 text-ink transition-colors hover:text-brown"
              >
                <Search size={19} strokeWidth={1.5} />
              </button>
              <div className="order-1 sm:order-none">
                {/* Phones put the bag where the account icon used to sit. */}
                <button
                  type="button"
                  aria-label={`Open cart, ${count} item${count === 1 ? "" : "s"}`}
                  onClick={openCart}
                  className="relative p-2 text-ink transition-colors hover:text-brown"
                >
                  <ShoppingBag size={19} strokeWidth={1.5} />
                  {count > 0 ? (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brown-dark px-1 text-[9px] font-semibold text-ivory">
                      {count}
                    </span>
                  ) : null}
                </button>
              </div>
              <div className="order-2 sm:order-none">
                {/* Phones put the account icon last (where the bag used to be). */}
                <div
                  className="relative"
                  onMouseEnter={() => setProfileOpen(true)}
                  onMouseLeave={() => setProfileOpen(false)}
                >
                  <button
                    type="button"
                    aria-label="Account menu"
                    aria-haspopup="menu"
                    aria-expanded={profileOpen}
                    onClick={() => setProfileOpen((v) => !v)}
                    className="flex items-center gap-1 p-2 text-ink transition-colors hover:text-brown"
                  >
                    <User size={19} strokeWidth={1.5} />
                    <ChevronDown
                      size={11}
                      strokeWidth={1.6}
                      className={cn("transition-transform duration-300", profileOpen && "rotate-180")}
                    />
                  </button>

                  <div
                    className={cn(
                      "absolute right-0 top-full w-64 pt-2 transition-all duration-200",
                      profileOpen
                        ? "pointer-events-auto translate-y-0 opacity-100"
                        : "pointer-events-none -translate-y-1 opacity-0",
                    )}
                    role="menu"
                  >
                    <div className="border border-line bg-ivory p-1.5 shadow-[0_18px_50px_-24px_rgba(28,25,23,0.45)]">
                      {isLoggedIn ? (
                        <>
                          {viewerName && !isStaff ? (
                            <p className="px-3 pb-1 pt-2 text-[10px] uppercase tracking-[0.14em] text-muted">
                              {viewerName}
                            </p>
                          ) : null}
                          {isStaff ? (
                            <Link
                              href="/admin/dashboard"
                              role="menuitem"
                              onClick={closeProfile}
                              className="mb-1 mt-1.5 flex items-center gap-2 border border-line bg-beige/40 px-3 py-2 text-[12.5px] font-medium text-ink transition-colors hover:bg-beige"
                            >
                              <LayoutDashboard size={14} strokeWidth={1.5} className="shrink-0" />
                              <span className="flex-1 whitespace-nowrap">Admin panel</span>
                              <span className="inline-flex shrink-0 items-center gap-1 border border-brown/30 px-1.5 py-0.5 text-[9px] uppercase tracking-[0.08em] text-brown">
                                <ShieldCheck size={9} strokeWidth={2} />
                                {staffRoleLabel}
                              </span>
                            </Link>
                          ) : null}
                          {/*
                            Notifications now live here instead of in the icon row: the
                            header keeps search · account · bag, and the bell is the first
                            thing inside the account menu, with its unread count.
                          */}
                          <Link
                            href="/account/notifications"
                            role="menuitem"
                            onClick={closeProfile}
                            className="flex items-center gap-2.5 px-3 py-2 text-[12.5px] text-ink-soft transition-colors hover:bg-beige/60 hover:text-ink"
                          >
                            <Bell size={14} strokeWidth={1.5} />
                            <span className="flex-1">Notifications</span>
                            {unreadNotifications > 0 ? (
                              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-brown-dark px-1 text-[9px] font-semibold text-ivory">
                                {unreadNotifications > 9 ? "9+" : unreadNotifications}
                              </span>
                            ) : null}
                          </Link>
                          <div className="my-1 h-px bg-line" />
                          <ProfileLink href="/account" icon={User} label="My profile" onClick={closeProfile} />
                          <ProfileLink href="/account/orders" icon={Package} label="My orders" onClick={closeProfile} />
                          <ProfileLink href="/track-order" icon={Truck} label="Track order" onClick={closeProfile} />
                          <ProfileLink href="/wishlist" icon={Heart} label="Wishlist" onClick={closeProfile} />
                          <ProfileLink href="/account/addresses" icon={MapPin} label="Saved addresses" onClick={closeProfile} />
                          <div className="my-1 h-px bg-line" />
                          <button
                            type="button"
                            role="menuitem"
                            onClick={handleLogout}
                            className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[12.5px] text-ink-soft transition-colors hover:bg-beige/60 hover:text-ink"
                          >
                            <LogOut size={14} strokeWidth={1.5} /> Sign out
                          </button>
                        </>
                      ) : (
                        <>
                          <ProfileLink href="/login" icon={LogIn} label="Sign in" onClick={closeProfile} />
                          <ProfileLink href="/register" icon={UserPlus} label="Create account" onClick={closeProfile} />
                          <div className="my-1 h-px bg-line" />
                          <ProfileLink href="/track-order" icon={Truck} label="Track order" onClick={closeProfile} />
                          <ProfileLink href="/wishlist" icon={Heart} label="Wishlist" onClick={closeProfile} />
                          <ProfileLink href="/faq" icon={HelpCircle} label="Help & FAQ" onClick={closeProfile} />
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Search surface — a centred palette on desktop, a full-width sheet on mobile */}
        <div
          id="header-search"
          className={cn(
            "absolute inset-x-0 top-full z-40 transition-all duration-300",
            searchOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0",
          )}
        >
          <div className="absolute inset-0 h-screen bg-ink/25 backdrop-blur-[2px]" onClick={() => setSearchOpen(false)} />
          <div className="container-x relative pb-4 pt-3 sm:pb-8 sm:pt-4">
            <div className="mx-auto max-w-2xl">
              {searchOpen ? (
                <SearchPalette
                  categories={menuCategories}
                  collections={menuCollections}
                  variant="panel"
                  autoFocus
                  onClose={() => setSearchOpen(false)}
                />
              ) : null}
            </div>
          </div>
        </div>

      </header>

      {/* Mobile drawer */}
      <div
        className={cn(
          "fixed inset-0 z-[45] lg:hidden",
          mobileOpen ? "pointer-events-auto" : "pointer-events-none",
        )}
        aria-hidden={!mobileOpen}
      >
        <div
          className={cn(
            "absolute inset-0 bg-ink/40 transition-opacity duration-300",
            mobileOpen ? "opacity-100" : "opacity-0",
          )}
          onClick={() => setMobileOpen(false)}
        />
        <div
          className={cn(
            "absolute left-0 top-0 flex h-full w-[86%] max-w-sm flex-col bg-ivory transition-transform duration-400",
            mobileOpen ? "translate-x-0" : "-translate-x-full",
          )}
          role="dialog"
          aria-label="Site menu"
        >
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <Logo compact />
            <button type="button" aria-label="Close menu" onClick={() => setMobileOpen(false)}>
              <X size={20} strokeWidth={1.5} />
            </button>
          </div>
          {/* One accordion section at a time — see MobileNav for why. */}
          <MobileNav
            nav={nav}
            categoriesFor={categoriesFor}
            kindFor={menuKind}
            collections={menuCollections}
            onNavigate={() => setMobileOpen(false)}
          />
          <div className="space-y-2 border-t border-line px-5 py-5">
            <Link
              href={isLoggedIn ? "/account" : "/login"}
              className="flex items-center gap-2 text-sm text-ink-soft"
              onClick={() => setMobileOpen(false)}
            >
              <User size={16} strokeWidth={1.5} />
              {isLoggedIn ? "My Account" : "Sign in / Register"}
            </Link>
            {isLoggedIn ? (
              <Link
                href="/account/notifications"
                className="flex items-center gap-2 text-sm text-ink-soft"
                onClick={() => setMobileOpen(false)}
              >
                <Bell size={16} strokeWidth={1.5} />
                Notifications
                {unreadNotifications > 0 ? (
                  <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-brown-dark px-1 text-[9px] font-semibold text-ivory">
                    {unreadNotifications > 9 ? "9+" : unreadNotifications}
                  </span>
                ) : null}
              </Link>
            ) : null}
            <Link
              href="/track-order"
              className="block text-sm text-ink-soft"
              onClick={() => setMobileOpen(false)}
            >
              Track Order
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}

/** One row inside the account dropdown. */
function ProfileLink({
  href,
  icon: Icon,
  label,
  onClick,
}: {
  href: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
  label: string;
  onClick?: () => void;
}) {
  return (
    <Link
      href={href}
      role="menuitem"
      onClick={onClick}
      className="flex items-center gap-2.5 px-3 py-2 text-[12.5px] text-ink-soft transition-colors hover:bg-beige/60 hover:text-ink"
    >
      <Icon size={14} strokeWidth={1.5} />
      {label}
    </Link>
  );
}
