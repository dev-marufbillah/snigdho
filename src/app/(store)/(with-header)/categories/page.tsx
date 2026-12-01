import type { Metadata } from "next";
import Link from "next/link";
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
        {/* Two shops, one click away — same language as the header, no extra chrome. */}
        <div className="mb-8 grid gap-3 sm:grid-cols-2">
          {[
            { href: "/women", label: "Women's Fashion", copy: "Coats, knitwear, tailoring and boots" },
            { href: "/men", label: "Men's Fashion", copy: "Outerwear, shirting, trousers and leather shoes" },
          ].map((shop) => (
            <Link
              key={shop.href}
              href={shop.href}
              className="group flex items-center justify-between gap-3 border border-line bg-white/60 px-5 py-4 transition-colors hover:border-ink"
            >
              <span>
                <span className="block font-serif text-lg text-ink">{shop.label}</span>
                <span className="mt-0.5 block text-[11.5px] text-muted">{shop.copy}</span>
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-ink/20 text-ink transition-colors group-hover:border-ink group-hover:bg-ink group-hover:text-ivory">
                <span aria-hidden>→</span>
              </span>
            </Link>
          ))}
        </div>
        <CategoryBrowser categories={browserCategories} collections={browserCollections} />
      </div>
    </div>
  );
}
