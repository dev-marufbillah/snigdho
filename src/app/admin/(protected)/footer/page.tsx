import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/guards";
import { connectDB } from "@/lib/db/connect";
import { Footer, type IFooter } from "@/models";
import { AdminPageHeader } from "@/components/admin/ui";
import { FooterManager } from "@/components/admin/FooterManager";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Footer" };

export default async function AdminFooterPage() {
  await requireAdmin("navigation:write");
  await connectDB();
  const footer = await Footer.findOne({ key: "footer" }).lean<IFooter>();

  return (
    <div>
      <AdminPageHeader
        title="Footer"
        description="Control the footer description, link columns, socials, contact details and copyright."
      />
      <FooterManager
        initial={{
          description: footer?.description ?? "",
          columns: (footer?.columns ?? []).map((column) => ({
            title: column.title,
            links: column.links.map((link) => ({ label: link.label, url: link.url })),
          })),
          socials: (footer?.socials ?? []).map((social) => ({ platform: social.platform, url: social.url })),
          contact: {
            phone: footer?.contact?.phone ?? "",
            email: footer?.contact?.email ?? "",
            address: footer?.contact?.address ?? "",
          },
          copyright: footer?.copyright ?? "",
          paymentNote: footer?.paymentNote ?? "",
          showNewsletter: footer?.showNewsletter ?? true,
        }}
      />
    </div>
  );
}
