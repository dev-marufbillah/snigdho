import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connectDB } from "@/lib/db/connect";
import { Category, Product } from "@/models";
import { listProducts } from "@/services/products";
import Link from "next/link";
import { ProductFilters } from "@/components/products/ProductFilters";
import { ProductGrid } from "@/components/products/ProductCard";
import { Pagination } from "@/components/products/Pagination";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState, Skeleton } from "@/components/ui";
import { formatBDT } from "@/lib/utils";
import type { ICategory } from "@/models";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

async function getCategory(slug: string) {
  await connectDB();
  return Category.findOne({ slug, isActive: true }).lean<ICategory>();
}

/**
 * The category's trail from the top of the tree (… → Shoes → Boots → Chelsea Boots)
 * and its direct children, so a category page can be browsed further down the tree
 * instead of dead-ending.
 */
async function getTrailAndChildren(category: ICategory) {
  await connectDB();
  const all = await Category.find({ isActive: true })
    .select("_id name slug parent")
    .sort({ order: 1, name: 1 })
    .lean<{ _id: unknown; name: string; slug: string; parent?: unknown }[]>();

  const trail: { name: string; slug: string }[] = [];
  let parentId = category.parent ? String(category.parent) : "";
  while (parentId) {
    const parent = all.find((item) => String(item._id) === parentId);
    if (!parent) break;
    trail.unshift({ name: parent.name, slug: parent.slug });
    parentId = parent.parent ? String(parent.parent) : "";
  }

  const children = all
    .filter((item) => String(item.parent ?? "") === String(category._id))
    .map((item) => ({ name: item.name, slug: item.slug }));

  /** This category, its children, and its siblings — the branch, not the whole catalogue. */
  const parentKey = String(category.parent ?? "");
  const branch = all
    .filter(
      (item) =>
        String(item._id) === String(category._id) ||
        String(item.parent ?? "") === String(category._id) ||
        (parentKey !== "" && String(item.parent ?? "") === parentKey),
    )
    .map((item) => ({ name: item.name, slug: item.slug }));

  return { trail, children, branch };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategory(slug);
  if (!category) return { title: "Category not found" };
  return {
    title: category.metaTitle || category.name,
    description:
      category.metaDescription ||
      category.description ||
      `Shop ${category.name} from the SNIGDHO FASHION winter collection.`,
    alternates: { canonical: `/categories/${category.slug}` },
    openGraph: { images: category.image ? [category.image] : undefined },
  };
}

function toArray(value: string | string[] | undefined): string[] {
  if (!value) return [];
  return Array.isArray(value) ? value.flatMap((v) => v.split(",")) : value.split(",").filter(Boolean);
}

export default async function CategoryPage({ params, searchParams }: Params) {
  const { slug } = await params;
  const query = await searchParams;
  const category = await getCategory(slug);
  if (!category) notFound();

  const page = Math.max(1, Number(query.page ?? 1) || 1);

  const [{ trail, children, branch }, result, facetsAgg] = await Promise.all([
    getTrailAndChildren(category),
    listProducts({
      category: slug,
      sizes: toArray(query.sizes),
      colors: toArray(query.colors),
      minPrice: query.minPrice ? Number(query.minPrice) : undefined,
      maxPrice: query.maxPrice ? Number(query.maxPrice) : undefined,
      inStock: query.inStock === "1",
      onSale: query.onSale === "1",
      sort: (typeof query.sort === "string" ? query.sort : "latest") as
        | "latest" | "price_asc" | "price_desc" | "popularity" | "best_selling",
      page,
      limit: 12,
    }),
    (async () => {
      await connectDB();
      const filter = { status: "published" as const, category: category._id };
      const [sizes, colors, prices] = await Promise.all([
        Product.distinct("sizes", filter),
        Product.distinct("colors", filter),
        Product.aggregate<{ min: number; max: number }>([
          { $match: filter },
          { $group: { _id: null, min: { $min: "$price" }, max: { $max: "$price" } } },
        ]),
      ]);
      return {
        sizes: (sizes as string[]).sort(),
        colors: (colors as { name: string; hex: string }[]).map((c) => ({ name: c.name, hex: c.hex })),
        priceRange: { min: Math.floor(prices[0]?.min ?? 0), max: Math.ceil(prices[0]?.max ?? 5000) },
      };
    })(),
  ]);

  return (
    <>
      <PageHeader
        eyebrow="Category"
        title={category.name}
        description={category.description || `Our complete ${category.name.toLowerCase()} selection.`}
        breadcrumb={[
          { label: "Shop", href: "/shop" },
          ...trail.map((crumb) => ({ label: crumb.name, href: `/categories/${crumb.slug}` })),
          { label: category.name },
        ]}
      />
      {children.length ? (
        <div className="border-b border-line/70 bg-ivory-deep/40">
          <div className="container-x flex flex-wrap items-center gap-2 py-3">
            <span className="text-[9.5px] font-medium uppercase tracking-[0.18em] text-muted">
              In {category.name}
            </span>
            {children.map((child) => (
              <Link
                key={child.slug}
                href={`/categories/${child.slug}`}
                className="border border-line bg-ivory px-2.5 py-1 text-[11.5px] text-ink-soft transition-colors hover:border-brown hover:text-ink"
              >
                {child.name}
              </Link>
            ))}
          </div>
        </div>
      ) : null}
      <div className="container-x pb-24 pt-10">
        <Suspense fallback={<Skeleton className="mb-8 h-10 w-full" />}>
          <ProductFilters
            facets={{
              /*
               * Sidebar category links used to list the WHOLE catalogue — with 28 categories that
               * became a wall of unrelated shops (Boots, Shirts, Fragrance…) under a single
               * category page. Show the branch you are standing in: this category, its children
               * and its siblings under the same parent.
               */
              categories: branch.map((c) => ({ slug: c.slug, name: c.name })),
              sizes: facetsAgg.sizes,
              colors: facetsAgg.colors,
              priceRange: facetsAgg.priceRange,
            }}
            total={result.total}
          />
        </Suspense>
        <div className="lg:pl-72">
          {result.products.length ? (
            <>
              <ProductGrid products={result.products} />
              <Pagination page={result.page} totalPages={result.totalPages} basePath={`/categories/${slug}`} searchParams={query} />
            </>
          ) : (
            <EmptyState
              title="Nothing here yet"
              description={`We are adding new ${category.name.toLowerCase()} soon. Explore the full collection in the meantime.`}
            />
          )}
          <p className="mt-10 text-center text-[11px] uppercase tracking-[0.16em] text-muted">
            Prices from {formatBDT(facetsAgg.priceRange.min)}
          </p>
        </div>
      </div>
    </>
  );
}
