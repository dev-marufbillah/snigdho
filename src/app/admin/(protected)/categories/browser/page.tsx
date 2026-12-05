import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { requireAdmin } from "@/lib/auth/guards";
import { connectDB } from "@/lib/db/connect";
import { Category, Collection, Product, type ICategory, type ICollection } from "@/models";
import { AdminPageHeader } from "@/components/admin/ui";
import { CategoryBrowserManager } from "@/components/admin/CategoryBrowserManager";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Category Browser" };

export default async function AdminCategoryBrowserPage() {
  await requireAdmin("categories:read");
  await connectDB();

  const [categories, collections, productRows] = await Promise.all([
    Category.find({}).sort({ order: 1, name: 1 }).lean<ICategory[]>(),
    Collection.find({}).sort({ order: 1, name: 1 }).lean<ICollection[]>(),
    Product.aggregate<{ _id: string; count: number }>([
      { $match: { isActive: true } },
      { $group: { _id: "$category", count: { $sum: 1 } } },
    ]),
  ]);

  const counts: Record<string, number> = {};
  for (const row of productRows) counts[String(row._id)] = row.count;

  const parents = categories.filter((category) => !category.parent);

  return (
    <div>
      <AdminPageHeader
        title="Category browser"
        description="Controls the Shop-by-Category page (Shop → View all). Order, imagery, copy and visibility here drive what customers browse."
        action={
          <div className="flex items-center gap-2">
            <Link
              href="/admin/categories"
              className="flex items-center gap-1 border border-line bg-white px-3.5 py-2 text-[11px] uppercase tracking-[0.1em] hover:border-ink"
            >
              <ArrowLeft size={12} /> Categories
            </Link>
            <a
              href="/categories"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1 border border-line bg-white px-3.5 py-2 text-[11px] uppercase tracking-[0.1em] hover:border-ink"
            >
              <ExternalLink size={12} /> View page
            </a>
          </div>
        }
      />

      <CategoryBrowserManager
        categories={parents.map((category) => ({
          _id: String(category._id),
          name: category.name,
          slug: category.slug,
          section: category.section ?? "both",
          description: category.description ?? "",
          image: category.image ?? "",
          order: category.order,
          isActive: category.isActive,
          showInNav: category.showInNav,
          productCount: counts[String(category._id)] ?? 0,
          children: categories
            .filter((child) => String(child.parent ?? "") === String(category._id))
            .map((child) => ({
              _id: String(child._id),
              name: child.name,
              slug: child.slug,
              image: child.image ?? "",
              isActive: child.isActive,
            })),
        }))}
        collections={collections.map((collection) => ({
          _id: String(collection._id),
          name: collection.name,
          slug: collection.slug,
          section: collection.section ?? "both",
          description: collection.description ?? "",
          image: collection.banner ?? "",
          order: collection.order,
          isActive: collection.isActive,
          featured: collection.featured,
        }))}
      />
    </div>
  );
}
