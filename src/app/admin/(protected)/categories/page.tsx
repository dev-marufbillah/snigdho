import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/guards";
import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/ui";
import { CategoriesManager } from "@/components/admin/CategoriesManager";
import { connectDB } from "@/lib/db/connect";
import { Category, Product, type ICategory } from "@/models";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Categories" };

export default async function AdminCategoriesPage() {
  await requireAdmin("categories:read");
  await connectDB();

  const categories = await Category.find({}).sort({ order: 1, name: 1 }).lean<ICategory[]>();
  const counts = await Product.aggregate<{ _id: string; count: number }>([
    { $group: { _id: "$category", count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((entry) => [String(entry._id), entry.count]));

  return (
    <div>
      <AdminPageHeader
        title="Categories"
        description="Create unlimited categories and subcategories. Order and visibility control the storefront navigation."
      />

      {/* Cheat-sheet: the three switches that decide where a new category shows up. */}
      <div className="mb-4 border border-line bg-white/70 p-3.5">
        <p className="mb-2 text-[10.5px] font-medium uppercase tracking-[0.14em] text-muted">
          A new category appears in…
        </p>
        <div className="grid gap-2 text-[12px] sm:grid-cols-3">
          <div className="border border-line/70 bg-ivory px-2.5 py-2">
            <p className="font-medium text-ink">Header menu</p>
            <p className="text-[11px] text-muted">Automatic when “Show in navigation” is on.</p>
          </div>
          <div className="border border-line/70 bg-ivory px-2.5 py-2">
            <p className="font-medium text-ink">Homepage strip</p>
            <p className="text-[11px] text-muted">
              Automatic for active categories. Pick or reorder them in{" "}
              <Link href="/admin/homepage" className="text-brown underline">
                Homepage → Featured categories
              </Link>
              .
            </p>
          </div>
          <div className="border border-line/70 bg-ivory px-2.5 py-2">
            <p className="font-medium text-ink">/categories page</p>
            <p className="text-[11px] text-muted">Every active category, newest order first.</p>
          </div>
        </div>
        <p className="mt-2 text-[11px] text-muted">
          <span className="mr-2 font-medium text-ink">Men&apos;s: {categories.filter((c) => c.section === "men").length}</span>
          <span className="mr-2 font-medium text-ink">Women&apos;s: {categories.filter((c) => c.section === "women").length}</span>
          <span className="mr-2 font-medium text-ink">Both: {categories.filter((c) => c.section === "both").length}</span>
          {" · "}
          {categories.filter((category) => category.isActive).length} active ·{" "}
          {categories.length} total · a category with 0 products still shows, so you can build it out later.
        </p>
      </div>
      <CategoriesManager
        categories={categories.map((category) => ({
          _id: String(category._id),
          name: category.name,
          slug: category.slug,
          section: (category.section ?? "both") as "men" | "women" | "both",
          description: category.description ?? "",
          image: category.image ?? "",
          parent: category.parent ? String(category.parent) : "",
          order: category.order,
          isActive: category.isActive,
          showInNav: category.showInNav,
          productCount: countMap.get(String(category._id)) ?? 0,
        }))}
      />
    </div>
  );
}
