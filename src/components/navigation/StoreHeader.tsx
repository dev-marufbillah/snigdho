"use client";

import { usePathname } from "next/navigation";
import { HeaderWithSearch } from "@/components/navigation/HeaderData";
import type { NavDropdownCategory, NavDropdownCollection, NavLink } from "@/types";

/**
 * Renders the site header everywhere except the home page.
 *
 * The home page mounts its own transparent header over the hero, so that the ivory
 * field reaches the very top of the viewport instead of being capped by a solid bar.
 * Keeping the decision here (client-side pathname) avoids threading route state
 * through the server layout.
 */
export function StoreHeader({
  nav,
  announcement,
  isLoggedIn,
  categories,
  collections,
  unreadNotifications = 0,
}: {
  nav: NavLink[];
  announcement?: string;
  isLoggedIn?: boolean;
  categories: NavDropdownCategory[];
  collections: NavDropdownCollection[];
  unreadNotifications?: number;
}) {
  const pathname = usePathname();
  if (pathname === "/") return null;
  return (
    <HeaderWithSearch
      nav={nav}
      announcement={announcement}
      isLoggedIn={isLoggedIn}
      categories={categories}
      collections={collections}
      unreadNotifications={unreadNotifications}
    />
  );
}
