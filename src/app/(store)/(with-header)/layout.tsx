import { HeaderWithSearch } from "@/components/navigation/HeaderData";
import { getCachedSiteSettings } from "@/services/settings";
import { getMenuData, getNavItems } from "@/services/content";
import type { NavLink } from "@/types";

/**
 * Solid header for every storefront route except the home page.
 *
 * This group exists so the "does this route get a bar, and which kind" decision is
 * made once, on the server, at build time — instead of by a client `usePathname()`
 * branch inside the (prerendered) root store layout, which could bake both bars into
 * the home page's static payload. See the comment in `(store)/layout.tsx`.
 */
export const revalidate = 60;

export default async function WithHeaderLayout({ children }: { children: React.ReactNode }) {
  const [settings, nav, menu] = await Promise.all([
    getCachedSiteSettings(),
    getNavItems(),
    getMenuData(),
  ]);

  const navLinks: NavLink[] = nav.length
    ? nav
    : [
        { label: "Home", url: "/" },
        { label: "Women's Fashion", url: "/women" },
        { label: "Men's Fashion", url: "/men" },
        { label: "Shop", url: "/shop" },
        { label: "Collections", url: "/collections" },
        { label: "About", url: "/about" },
        { label: "Contact", url: "/contact" },
      ];

  return (
    <>
      <HeaderWithSearch
        nav={navLinks}
        announcement={settings.store.announcementEnabled ? settings.store.announcement : undefined}
        categories={menu.categories}
        collections={menu.collections}
      />
      {children}
    </>
  );
}
