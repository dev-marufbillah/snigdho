import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Upload } from "lucide-react";
import { requireAdmin } from "@/lib/auth/guards";
import { connectDB } from "@/lib/db/connect";
import { Category, Collection } from "@/models";
import { AdminPageHeader } from "@/components/admin/ui";
import { ProductTable } from "@/components/admin/ProductTable";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Products" };

export default async function AdminProductsPage() {
  await requireAdmin("products:read");
  await connectDB();
  const [categories, collections] = await Promise.all([
    Category.find({}).select("name slug").sort({ name: 1 }).lean<{ _id: string; name: string; slug: string }[]>(),
    Collection.find({}).select("name slug").sort({ name: 1 }).lean<{ _id: string; name: string; slug: string }[]>(),
  ]);

  return (
    <div>
      <AdminPageHeader
        title="Products"
        description="Create, publish and manage every product in the catalogue."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/admin/products/import"
              className="flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-[11px] uppercase tracking-[0.12em] text-ink hover:bg-sand"
            >
              <Upload size={13} /> Import CSV
            </Link>
            <Link
              href="/admin/products/new"
              className="flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[11px] uppercase tracking-[0.12em] text-ivory hover:bg-brown-dark"
            >
              <Plus size={13} /> Add product
            </Link>
          </div>
        }
      />
      <ProductTable
        categories={categories.map((c) => ({ _id: String(c._id), name: c.name, slug: c.slug }))}
        collections={collections.map((c) => ({ _id: String(c._id), name: c.name, slug: c.slug }))}
      />
    </div>
  );
}
