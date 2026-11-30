import { StoreHeader } from "@/components/navigation/StoreHeader";
import { Footer } from "@/components/layout/Footer";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { Providers } from "@/components/shared/Providers";
import { getCachedSiteSettings, getFooter } from "@/services/settings";
import { getNavItems, getMenuData } from "@/services/content";
import { SessionSync } from "@/components/account/SessionSync";
import type { FooterData, NavLink } from "@/types";

/**
 * The shell is deliberately STATIC.
 *
 * It used to read the customer session here, which made every storefront route
 * dynamic (≈0.9 s TTFB on the home page even with the data cached). The session now
 * arrives after paint via <SessionSync /> → GET /api/auth/session, which costs one
 * small request and lets the CDN serve the shell immediately. Account-only pages
 * still check the session on the server before rendering anything private.
 */
export const revalidate = 60;

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [settings, footer, nav, menu] = await Promise.all([
    getCachedSiteSettings(),
    getFooter(),
    getNavItems(),
    getMenuData(),
  ]);

  const navLinks: NavLink[] = nav.length
    ? nav
    : [
        { label: "Home", url: "/" },
        { label: "Shop", url: "/shop" },
        { label: "Collections", url: "/collections" },
        { label: "About", url: "/about" },
        { label: "Contact", url: "/contact" },
      ];

  const footerData: FooterData | null = footer
    ? {
        description: footer.description,
        columns: footer.columns.map((c) => ({
          title: c.title,
          links: c.links.map((l) => ({ label: l.label, url: l.url })),
        })),
        socials: footer.socials.map((s) => ({ platform: s.platform, url: s.url })),
        contact: footer.contact,
        copyright: footer.copyright,
        paymentNote: footer.paymentNote,
        showNewsletter: footer.showNewsletter,
      }
    : null;

  return (
    <Providers>
      <StoreHeader
        nav={navLinks}
        announcement={settings.store.announcementEnabled ? settings.store.announcement : undefined}
        categories={menu.categories}
        collections={menu.collections}
      />
      <main className="min-h-screen">{children}</main>
      <Footer data={footerData} />
      <CartDrawer />
      <SessionSync />
    </Providers>
  );
}
