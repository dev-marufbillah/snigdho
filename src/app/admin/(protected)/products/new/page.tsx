import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/guards";
import { connectDB } from "@/lib/db/connect";
import { Category, Collection } from "@/models";
import { AdminPageHeader } from "@/components/admin/ui";
import { ProductForm, EMPTY_PRODUCT } from "@/components/admin/ProductForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "New Product" };

export default async function NewProductPage() {
  await requireAdmin("products:write");
  await connectDB();
  const [categories, collections] = await Promise.all([
    Category.find({}).select("name slug parent section").sort({ name: 1 }).lean<{ _id: string; name: string; slug: string; parent?: string; section?: string }[]>(),
    Collection.find({}).select("name slug").sort({ name: 1 }).lean<{ _id: string; name: string; slug: string }[]>(),
  ]);

  return (
    <div>
      <AdminPageHeader
        title="New product"
        description="Add a piece to the catalogue. Save as a draft until it is ready to publish."
      />
      <ProductForm
        initial={EMPTY_PRODUCT}
        categories={categories.map((c) => ({ _id: String(c._id), name: c.name, slug: c.slug, parent: c.parent ? String(c.parent) : null, section: c.section ?? "both" }))}
        collections={collections.map((c) => ({ _id: String(c._id), name: c.name, slug: c.slug }))}
      />
    </div>
  );
}
