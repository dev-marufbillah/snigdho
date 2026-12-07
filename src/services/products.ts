import "server-only";
import { unstable_cache } from "next/cache";
import mongoose, { type FilterQuery } from "mongoose";
import { connectDB } from "@/lib/db/connect";
import { Category, Product, type IProduct } from "@/models";
import type { ProductCardData, ProductDetailData } from "@/types";

type PopulatedCategory = { name?: string; slug?: string };
type LeanProduct = Omit<IProduct, "collections"> & {
  category?: PopulatedCategory | null;
  collections?: { name?: string; slug?: string }[];
};

export interface ProductQuery {
  q?: string;
  /** "men" | "women" — also matches products marked "both". */
  section?: "men" | "women";
  category?: string; // slug
  subcategory?: string; // slug
  collection?: string; // slug
  sizes?: string[];
  colors?: string[];
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  onSale?: boolean;
  sort?: "latest" | "price_asc" | "price_desc" | "popularity" | "best_selling";
  page?: number;
  limit?: number;
  featured?: boolean;
  newArrival?: boolean;
  bestSeller?: boolean;
}

export interface ProductListResult {
  products: ProductCardData[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function toCard(
  product: Pick<
    IProduct,
    | "_id" | "name" | "slug" | "price" | "compareAtPrice" | "images" | "colors"
    | "sizes" | "isNewArrival" | "isBestSeller" | "stock" | "ratingAverage" | "ratingCount"
  >,
  categoryName?: string,
): ProductCardData {
  return {
    _id: String(product._id),
    name: product.name,
    slug: product.slug,
    price: product.price,
    compareAtPrice: product.compareAtPrice ?? null,
    images: product.images ?? [],
    colors: product.colors ?? [],
    sizes: product.sizes ?? [],
    isNewArrival: product.isNewArrival,
    isBestSeller: product.isBestSeller,
    stock: product.stock,
    ratingAverage: product.ratingAverage ?? 0,
    ratingCount: product.ratingCount ?? 0,
    categoryName,
  };
}

/** Build a Mongo filter from validated query params. */
export async function buildProductFilter(query: ProductQuery): Promise<FilterQuery<IProduct>> {
  const filter: FilterQuery<IProduct> = { status: "published" };

  if (query.q) {
    const term = query.q.trim();
    if (term) {
      const rx = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ name: rx }, { sku: rx }, { tags: rx }, { shortDescription: rx }];
    }
  }

  if (query.section) {
    // "both" products appear in either shop, and products created before the section
    // field existed have no value at all — they count as "both" so nothing disappears.
    const sectionClause: FilterQuery<IProduct> = {
      $or: [
        { section: { $in: [query.section, "both"] } },
        { section: { $exists: false } },
        { section: null },
      ],
    };
    const existing = (filter.$and as FilterQuery<IProduct>[] | undefined) ?? [];
    filter.$and = [...existing, sectionClause];
  }

  if (query.category) {
    /**
     * Categories nest to any depth, so a slug can point at a top category, a
     * subcategory or a sub-subcategory. Load the tree once, resolve the slug, and match
     * "this category and everything under it" in every place a product can be tagged:
     * `category` + `categories` (multi), `subcategory` + `subcategories` (legacy pairs).
     */
    const tree = await Category.find({})
      .select("_id slug parent")
      .lean<{ _id: mongoose.Types.ObjectId; slug: string; parent?: mongoose.Types.ObjectId | null }[]>();

    const node = tree.find((item) => item.slug === query.category);
    if (!node) return { _id: null };

    const childrenOf = new Map<string, string[]>();
    for (const item of tree) {
      const parent = String(item.parent ?? "");
      if (!parent) continue;
      childrenOf.set(parent, [...(childrenOf.get(parent) ?? []), String(item._id)]);
    }
    const descendantsOf = (id: string): string[] =>
      (childrenOf.get(id) ?? []).flatMap((child) => [child, ...descendantsOf(child)]);

    const scope = [String(node._id), ...descendantsOf(String(node._id))];
    const ancestors: string[] = [];
    let parentId = node.parent ? String(node.parent) : "";
    while (parentId) {
      ancestors.push(parentId);
      const parent = tree.find((item) => String(item._id) === parentId);
      parentId = parent?.parent ? String(parent.parent) : "";
    }

    const categoryClause: FilterQuery<IProduct> = {
      $or: [
        { category: { $in: scope } },
        { categories: { $in: scope } },
        { subcategories: { $in: scope } },
        // Older shape: the parent lives in `category`, the chosen child in `subcategory`.
        { category: { $in: [...scope, ...ancestors] }, subcategory: { $in: scope } },
      ],
    };
    const existing = (filter.$and as FilterQuery<IProduct>[] | undefined) ?? [];
    filter.$and = [...existing, categoryClause];
  }

  if (query.subcategory) {
    const sub = await Category.findOne({ slug: query.subcategory }).select("_id").lean<{ _id: mongoose.Types.ObjectId }>();
    filter.subcategory = sub?._id ?? null;
  }

  if (query.collection) {
    const collection = await mongoose.model("Collection").findOne({ slug: query.collection }).select("_id").lean<{ _id: mongoose.Types.ObjectId }>();
    filter.collections = collection?._id ?? null;
  }

  if (query.sizes?.length) filter.sizes = { $in: query.sizes };
  if (query.colors?.length) filter["colors.name"] = { $in: query.colors };

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    filter.price = {};
    if (query.minPrice !== undefined) filter.price.$gte = query.minPrice;
    if (query.maxPrice !== undefined) filter.price.$lte = query.maxPrice;
  }

  if (query.inStock) filter.stock = { $gt: 0 };
  if (query.onSale) {
    filter.$expr = { $gt: ["$compareAtPrice", "$price"] };
  }
  if (query.featured) filter.isFeatured = true;
  if (query.newArrival) filter.isNewArrival = true;
  if (query.bestSeller) filter.isBestSeller = true;

  return filter;
}

function sortSpec(sort: ProductQuery["sort"]): Record<string, 1 | -1> {
  switch (sort) {
    case "price_asc":
      return { price: 1, _id: -1 };
    case "price_desc":
      return { price: -1, _id: -1 };
    case "popularity":
      return { soldCount: -1, createdAt: -1 };
    case "best_selling":
      return { soldCount: -1, _id: -1 };
    default:
      return { createdAt: -1, _id: -1 };
  }
}

export async function listProducts(query: ProductQuery): Promise<ProductListResult> {
  await connectDB();
  const page = Math.max(1, Math.floor(query.page ?? 1));
  const limit = Math.min(48, Math.max(1, Math.floor(query.limit ?? 12)));
  const filter = await buildProductFilter(query);

  const [products, total] = await Promise.all([
    Product.find(filter)
      .select("name slug price compareAtPrice images colors sizes isNewArrival isBestSeller stock ratingAverage ratingCount category createdAt soldCount")
      .populate("category", "name")
      .sort(sortSpec(query.sort))
      .skip((page - 1) * limit)
      .limit(limit)
      .lean<LeanProduct[]>(),
    Product.countDocuments(filter),
  ]);

  return {
    products: products.map((p) =>
      toCard(p, typeof p.category === "object" ? p.category?.name : undefined),
    ),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getProductsByIds(ids: string[], limit = 8): Promise<ProductCardData[]> {
  await connectDB();
  const valid = ids.filter((id) => mongoose.Types.ObjectId.isValid(id));
  if (!valid.length) return [];
  const products = await Product.find({ _id: { $in: valid }, status: "published" })
    .populate("category", "name")
    .limit(limit)
    .lean<LeanProduct[]>();
  return products.map((p) => toCard(p, typeof p.category === "object" ? p.category?.name : undefined));
}

async function getProductBySlug_uncached(slug: string): Promise<ProductDetailData | null> {
  await connectDB();
  /*
   * `status: "published"` is what makes the admin's publish switch mean something: a product set
   * back to draft vanishes from the shop, from search and from its own URL in one move.
   */
  // `status: "published"` means an unpublished product's URL stops resolving too, not just its card.
  const product = await Product.findOne({ slug: slug.toLowerCase(), status: "published" })
    .populate("category", "name slug")
    .populate("collections", "name slug")
    .lean<LeanProduct>();
  if (!product) return null;

  return {
    _id: String(product._id),
    name: product.name,
    slug: product.slug,
    sku: product.sku,
    price: product.price,
    compareAtPrice: product.compareAtPrice ?? null,
    images: product.images ?? [],
    description: product.description,
    shortDescription: product.shortDescription,
    tags: product.tags ?? [],
    variants: (product.variants ?? []).map((v) => ({
      _id: v._id ? String(v._id) : undefined,
      sku: v.sku,
      size: v.size,
      color: v.color,
      colorHex: v.colorHex,
      stock: v.stock,
      price: v.price,
    })),
    sizes: product.sizes ?? [],
    colors: product.colors ?? [],
    stock: product.stock,
    isNewArrival: product.isNewArrival,
    isBestSeller: product.isBestSeller,
    ratingAverage: product.ratingAverage ?? 0,
    ratingCount: product.ratingCount ?? 0,
    categorySlug: typeof product.category === "object" ? product.category?.slug : undefined,
    categoryName: typeof product.category === "object" ? product.category?.name : undefined,
    collections: (product.collections ?? []).map((c) => c?.name).filter((n): n is string => Boolean(n)),
    returnPolicy: product.returnPolicy,
    metaTitle: product.metaTitle,
    metaDescription: product.metaDescription,
  };
}

async function getRelatedProducts_uncached(
  productId: string,
  categoryId: string | undefined,
  limit = 4,
): Promise<ProductCardData[]> {
  await connectDB();
  const filter: FilterQuery<IProduct> = {
    status: "published",
    _id: { $ne: new mongoose.Types.ObjectId(productId) },
  };
  if (categoryId && mongoose.Types.ObjectId.isValid(categoryId)) filter.category = categoryId;
  const inCategory = await Product.find(filter)
    .populate("category", "name")
    .sort({ soldCount: -1, createdAt: -1 })
    .limit(limit)
    .lean<LeanProduct[]>();

  // A category with one product used to render an empty "You may also like" block.
  // Fall back to the rest of the catalogue so the rail is never blank.
  let products = inCategory;
  if (products.length < limit) {
    const seen = new Set(products.map((p) => String(p._id)));
    const filler = await Product.find({
      status: "published",
      _id: { $ne: new mongoose.Types.ObjectId(productId) },
    })
      .populate("category", "name")
      .sort({ isFeatured: -1, soldCount: -1, createdAt: -1 })
      .limit(limit * 3)
      .lean<LeanProduct[]>();
    products = [...products, ...filler.filter((p) => !seen.has(String(p._id)))].slice(0, limit);
  }
  return products.map((p) => toCard(p, typeof p.category === "object" ? p.category?.name : undefined));
}

export async function getCategoryIdBySlug(slug: string): Promise<string | undefined> {
  await connectDB();
  const cat = await Category.findOne({ slug }).select("_id").lean<{ _id: mongoose.Types.ObjectId }>();
  return cat?._id ? String(cat._id) : undefined;
}

export async function getSaleProducts(limit = 8): Promise<ProductCardData[]> {
  await connectDB();
  const products = await Product.find({
    status: "published",
    $expr: { $gt: ["$compareAtPrice", "$price"] },
  })
    .populate("category", "name")
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean<LeanProduct[]>();
  return products.map((p) => toCard(p, typeof p.category === "object" ? p.category?.name : undefined));
}

/**
 * Product detail is the page a shopper opens most often, and its data only changes
 * when an admin edits the product. Cached per slug for a minute; admin writes call
 * revalidatePath, so an edit is visible immediately.
 */
export const getProductBySlug = unstable_cache(
  async (slug: string) => getProductBySlug_uncached(slug),
  ["product-detail"],
  { revalidate: 60, tags: ["products"] },
);

export const getRelatedProducts = unstable_cache(
  async (...args: Parameters<typeof getRelatedProducts_uncached>) => getRelatedProducts_uncached(...args),
  ["product-related"],
  { revalidate: 120, tags: ["products"] },
);
