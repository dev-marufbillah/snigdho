import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/PageHeader";
import { CategoryBrowser, type BrowserCategory, type BrowserCollection } from "@/components/store/CategoryBrowser";
import { getCategories, getCollections } from "@/services/content";
import { connectDB } from "@/lib/db/connect";
import { Product, type ICategory } from "@/models";

// Public, session-free content: cache it at the edge and refresh every 120s.
export const revalidate = 120;

export const metadata: Metadata = {
  title: "Shop by Category",
  description: "Browse every SNIGDHO FASHION category — coats, knitwear, jackets and accessories.",
  alternates: { canonical: "/categories" },
};

/** Live product counts per category so the cards never show a stale number. */
async function productCounts(): Promise<Record<string, number>> {
  try {
    await connectDB();
    const rows = await Product.aggregate<{ _id: string; count: number }>([
      { $match: { isActive: true } },
      { $group: { _id: "$category", count: { $sum: 1 } } },
    ]);
    const byCategoryId: Record<string, number> = {};
    for (const row of rows) byCategoryId[String(row._id)] = row.count;
    return byCategoryId;
  } catch {
    return {};
  }
}

export default async function CategoriesPage() {
  const [categories, collections, counts] = await Promise.all([
    getCategories(),
    getCollections(),
    productCounts(),
  ]);

  // Build parent/child tree for the browser.
  const parents = categories.filter((category) => !category.parent);
  const childrenOf = (parentId: string) =>
    categories.filter((category) => String(category.parent ?? "") === parentId);

  const browserCategories: BrowserCategory[] = parents.map((category: ICategory) => ({
    _id: String(category._id),
    name: category.name,
    slug: category.slug,
    description: category.description,
    image: category.image,
    productCount: counts[String(category._id)] ?? 0,
    children: childrenOf(String(category._id)).map((child) => ({
      _id: String(child._id),
      name: child.name,
      slug: child.slug,
      image: child.image,
    })),
  }));

  const browserCollections: BrowserCollection[] = collections.map((collection) => ({
    _id: String(collection._id),
    name: collection.name,
    slug: collection.slug,
    description: collection.description,
    image: collection.banner,
    productCount: 0,
  }));

  return (
    <div className="pb-24">
      <PageHeader eyebrow="Browse" title="Shop by Category" description="Every piece in the collection, organised the way you shop." />
      <div className="container-x mt-10">
        <CategoryBrowser categories={browserCategories} collections={browserCollections} />
      </div>
    </div>
  );
}
