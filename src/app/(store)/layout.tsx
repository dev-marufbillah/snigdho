import { Footer } from "@/components/layout/Footer";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { Providers } from "@/components/shared/Providers";
import { getCachedSiteSettings, getFooter } from "@/services/settings";
import { getCachedShippingPromise } from "@/services/shipping";
import { ScrollMotion } from "@/components/shared/ScrollMotion";
import { Tilt3D } from "@/components/shared/Tilt3D";
import { PageDissolve } from "@/components/shared/PageDissolve";
import { ShippingRail } from "@/components/shared/ShippingRail";
import { SessionSync } from "@/components/account/SessionSync";
import { WhatsAppButton } from "@/components/shared/WhatsAppButton";
import type { FooterData } from "@/types";

/**
 * The storefront shell is deliberately STATIC.
 *
 * It used to read the customer session here, which made every storefront route
 * dynamic (≈0.9 s TTFB on the home page even with the data cached). The session now
 * arrives after paint via <SessionSync /> → GET /api/auth/session, which costs one
 * small request and lets the CDN serve the shell immediately. Account-only pages
 * still check the session on the server before rendering anything private.
 *
 * The header is NOT rendered here any more. `/` needs a transparent bar floating
 * over the hero while every other route needs the solid bar, and the layout is
 * route-agnostic. Picking between the two inside the layout required a client
 * `usePathname()` branch, and because this layout is prerendered the choice was
 * baked into the static payload — on the home page both bars could paint (a
 * duplicated `SNIGDHO / FASHION` stack over the hero). The decision now belongs to
 * route groups, where it is made once, on the server, at build time:
 *
 *   (store)/(home)/page.tsx          → mounts its own transparent HeaderWithSearch
 *   (store)/(with-header)/layout.tsx → mounts the solid HeaderWithSearch for everything else
 */
export const revalidate = 60;

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  /* Rendered into the DOM as data so the delivery rail needs no extra request of its own. */
  const shippingPromise = await getCachedShippingPromise();
  const [footer, site] = await Promise.all([getFooter(), getCachedSiteSettings()]);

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
      <ScrollMotion />
      {/* Pointer tilt / hero camera. Zero dependencies, off on touch and reduced-motion. */}
      <Tilt3D />
      {/* Longines-style static dissolve on every internal navigation (desktop + mobile). */}
      <PageDissolve />
      {/* The server hands the promise straight to the client rail — no fetch, no layout shift. */}
      <ShippingRail promise={shippingPromise} />
      <main className="min-h-screen">{children}</main>
      <Footer
        data={footerData}
        paymentLogos={site.payments?.logos}
        /* Same switches the checkout reads — a method that is off is not advertised. */
        payments={{
          cod: site.store.codEnabled,
          bkash: Boolean(site.payments?.bkash.enabled && site.payments.bkash.number),
          nagad: Boolean(site.payments?.nagad.enabled && site.payments.nagad.number),
          card: Boolean(site.store.gatewayEnabled),
          bank: Boolean(site.payments?.bank.enabled),
        }}
      />
      <CartDrawer />
      {/* Number lives in Admin → Settings → General, so no redeploy is needed to change it. */}
      <WhatsAppButton
        phone={site.phone}
        number={site.whatsapp?.number}
        message={site.whatsapp?.message}
        enabled={site.whatsapp?.enabled ?? true}
      />
      <SessionSync />
    </Providers>
  );
}
