import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/guards";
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
      <CategoriesManager
        categories={categories.map((category) => ({
          _id: String(category._id),
          name: category.name,
          slug: category.slug,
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
