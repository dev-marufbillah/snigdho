import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/guards";
import { connectDB } from "@/lib/db/connect";
import { Page, type IPage } from "@/models";
import { AdminPageHeader } from "@/components/admin/ui";
import { PagesManager } from "@/components/admin/PagesManager";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Pages" };

export default async function AdminPagesPage() {
  await requireAdmin("pages:write");
  await connectDB();
  const pages = await Page.find({}).sort({ title: 1 }).lean<IPage[]>();

  return (
    <div>
      <AdminPageHeader
        title="Pages (CMS)"
        description="About, Contact, FAQ and all policy pages are edited here and load live on the storefront."
      />
      <PagesManager
        pages={pages.map((page) => ({
          _id: String(page._id),
          title: page.title,
          slug: page.slug,
          content: page.content,
          excerpt: page.excerpt ?? "",
          isPublished: page.isPublished,
          metaTitle: page.metaTitle ?? "",
          metaDescription: page.metaDescription ?? "",
        }))}
      />
    </div>
  );
}
