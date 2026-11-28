import { StoreHeader } from "@/components/navigation/StoreHeader";
import { Footer } from "@/components/layout/Footer";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { Providers } from "@/components/shared/Providers";
import { getCachedSiteSettings, getFooter } from "@/services/settings";
import { getNavItems, getMenuData } from "@/services/content";
import { getCustomerSession } from "@/lib/auth/session";
import { unreadNotificationCount } from "@/services/notifications";
import type { FooterData, NavLink } from "@/types";

export const dynamic = "force-dynamic";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  // The session is a signed cookie, so it needs no database round trip, and the
  // shell readers are all cached — this layout is now nearly free per request.
  const [settings, footer, nav, session, menu] = await Promise.all([
    getCachedSiteSettings(),
    getFooter(),
    getNavItems(),
    getCustomerSession(),
    getMenuData(),
  ]);

  const unread = session ? await unreadNotificationCount(session.sub) : 0;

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
        isLoggedIn={Boolean(session)}
        categories={menu.categories}
        collections={menu.collections}
        unreadNotifications={unread}
      />
      <main key={String(session?.sub ?? "guest")} className="min-h-screen">{children}</main>
      <Footer data={footerData} />
      <CartDrawer />
    </Providers>
  );
}
