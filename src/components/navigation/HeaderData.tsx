"use client";

import { useState } from "react";
import { Header } from "@/components/navigation/Header";
import type { NavDropdownCategory, NavDropdownCollection, NavLink } from "@/types";

/**
 * Client wrapper that owns the centred search overlay state, so the header stays a
 * thin presentation layer and the overlay can sit outside the header's stacking box.
 */
export function HeaderWithSearch({
  nav,
  announcement,
  transparent = false,
  isLoggedIn,
  categories,
  collections,
  unreadNotifications,
}: {
  nav: NavLink[];
  announcement?: string;
  transparent?: boolean;
  /** Leave undefined so the header personalises itself on the client. */
  isLoggedIn?: boolean;
  categories: NavDropdownCategory[];
  collections: NavDropdownCollection[];
  unreadNotifications?: number;
}) {
  const [searchOpen, setSearchOpen] = useState(false);
  return (
    <Header
      nav={nav}
      announcement={announcement}
      transparent={transparent}
      isLoggedIn={isLoggedIn}
      menuCategories={categories}
      menuCollections={collections}
      unreadNotifications={unreadNotifications}
      searchOpen={searchOpen}
      onSearchOpenChange={setSearchOpen}
    />
  );
}
