import "server-only";
import { connectDB } from "@/lib/db/connect";
import { Category, Collection, Product, type ICategory, type ICollection } from "@/models";
import { listProducts } from "@/services/products";
import { toCard } from "@/services/products";
import type { SectionCategoryCard, SectionCollectionCard } from "@/components/store/SectionShop";
import type { ProductCardData } from "@/types";

export type ShopSide = "men" | "women";

/**
 * Everything the Men's / Women's shop page needs, in one round trip.
 *
 * A category belongs to a shop when it is marked for it — or marked "both", which is
 * what every category was before sections existed. Products follow the same rule, so a
 * piece marked "both" appears in both shops.
 */
export async function getSectionShop(side: ShopSide): Promise<{
  categories: SectionCategoryCard[];
  newArrivals: ProductCardData[];
  bestSellers: ProductCardData[];
  totalProducts: number;
  banner: string;
  collections: SectionCollectionCard[];
}> {
  await connectDB();

  const sectionMatch = {
    $or: [{ section: { $in: [side, "both"] } }, { section: { $exists: false } }, { section: null }],
  };

  const allCategories = await Category.find({ isActive: true, ...sectionMatch })
    .sort({ order: 1, name: 1 })
    .lean<ICategory[]>();

  const childrenOf = (id: string) =>
    allCategories.filter((category) => String(category.parent ?? "") === id);

  // Top-level categories become the rail; their children are shown inside them.
  const roots = allCategories.filter((category) => !category.parent);

  const collections = await Collection.find({ isActive: true, ...sectionMatch })
    .sort({ order: 1, name: 1 })
    .lean<ICollection[]>();

  const [latest, best, counts] = await Promise.all([
    listProducts({ section: side, sort: "latest", limit: 8 }),
    listProducts({ section: side, sort: "best_selling", limit: 4 }),
    Product.aggregate<{ _id: string; count: number }>([
      { $match: { status: "published", ...sectionMatch } },
      { $group: { _id: "$category", count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(counts.map((row) => [String(row._id), row.count]));
  // Distinct pieces in this shop — a product in three categories still counts once.
  const totalProducts = await Product.countDocuments({ status: "published", ...sectionMatch });

  const categories: SectionCategoryCard[] = roots.map((category) => ({
    _id: String(category._id),
    name: category.name,
    slug: category.slug,
    image: category.image,
    productCount: countMap.get(String(category._id)) ?? 0,
    children: childrenOf(String(category._id)).map((child) => ({
      _id: String(child._id),
      name: child.name,
      slug: child.slug,
    })),
  }));

  return {
    categories,
    collections: collections.map((collection) => ({
      _id: String(collection._id),
      name: collection.name,
      slug: collection.slug,
      banner: collection.banner ?? "",
      description: collection.description ?? "",
    })),
    newArrivals: latest.products,
    bestSellers: best.products.filter((product) => !latest.products.some((p) => p._id === product._id)),
    totalProducts,
    banner: roots.find((category) => category.image)?.image ?? "",
  };
}

/** Products for the "View all" view of a shop, with the same filters as /shop. */
export async function listSectionProducts(side: ShopSide, query: Record<string, string | undefined>) {
  const result = await listProducts({
    section: side,
    sort: (query.sort as "latest" | "price_asc" | "price_desc" | "popularity" | "best_selling" | undefined) ?? "latest",
    page: Math.max(1, Number(query.page ?? 1) || 1),
    limit: 12,
  });
  return result;
}

export { toCard };
