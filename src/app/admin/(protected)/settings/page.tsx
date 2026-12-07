import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/guards";
import { getSiteSettings } from "@/services/settings";
import { AdminPageHeader } from "@/components/admin/ui";
import { SettingsManager } from "@/components/admin/SettingsManager";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Store Settings" };

export default async function AdminSettingsPage() {
  await requireAdmin("settings:write");
  const settings = await getSiteSettings();

  return (
    <div>
      <AdminPageHeader
        title="Store settings"
        description="Branding, contact details, SEO defaults and store behaviour — all applied dynamically."
      />
      <SettingsManager
        initial={{
          siteName: settings.siteName,
          contactEmail: settings.contactEmail,
          phone: settings.phone,
          address: settings.address,
          currency: settings.currency,
          country: settings.country,
          timezone: settings.timezone,
          colors: settings.colors,
          seo: {
            metaTitle: settings.seo.metaTitle,
            metaDescription: settings.seo.metaDescription,
            ogImage: settings.seo.ogImage ?? "",
            keywords: settings.seo.keywords,
            robots: settings.seo.robots,
          },
          socials: settings.socials,
          whatsapp: settings.whatsapp,
          payments: settings.payments,
          store: settings.store,
        }}
      />
    </div>
  );
}
