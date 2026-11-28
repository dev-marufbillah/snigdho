import type { Metadata } from "next";
import { Suspense } from "react";
import { listProducts } from "@/services/products";
import { getCategories } from "@/services/content";
import { ProductFilters } from "@/components/products/ProductFilters";
import { ProductGrid } from "@/components/products/ProductCard";
import { Pagination } from "@/components/products/Pagination";
import { EmptyState, Skeleton } from "@/components/ui";
import { PageHeader } from "@/components/shared/PageHeader";
import { Product } from "@/models";
import { connectDB } from "@/lib/db/connect";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shop All",
  description: "Explore the full SNIGDHO FASHION winter collection — jackets, coats, knitwear and accessories.",
  alternates: { canonical: "/shop" },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function toArray(value: string | string[] | undefined): string[] {
  if (!value) return [];
  return Array.isArray(value) ? value.flatMap((v) => v.split(",")) : value.split(",").filter(Boolean);
}

async function getFacets() {
  await connectDB();
  const categories = await getCategories();
  const [sizeAgg, colorAgg, priceAgg] = await Promise.all([
    Product.distinct("sizes", { status: "published" }),
    Product.distinct("colors.name", { status: "published" }),
    Product.aggregate<{ min: number; max: number }>([
      { $match: { status: "published" } },
      { $group: { _id: null, min: { $min: "$price" }, max: { $max: "$price" } } },
    ]),
  ]);

  // Map colour names back to their hex values.
  const colorDocs = await Product.find({ status: "published" }).select("colors").lean<{ colors: { name: string; hex: string }[] }[]>();
  const colorMap = new Map<string, string>();
  for (const doc of colorDocs) {
    for (const color of doc.colors ?? []) colorMap.set(color.name, color.hex);
  }

  return {
    categories: categories.map((c) => ({ slug: c.slug, name: c.name })),
    sizes: (sizeAgg as string[]).sort((a, b) => a.localeCompare(b)),
    colors: (colorAgg as string[]).map((name) => ({ name, hex: colorMap.get(name) ?? "#d8cbb8" })),
    priceRange: {
      min: Math.floor(priceAgg[0]?.min ?? 0),
      max: Math.ceil(priceAgg[0]?.max ?? 5000),
    },
  };
}

export default async function ShopPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const page = Math.max(1, Number(params.page ?? 1) || 1);

  const [result, facets] = await Promise.all([
    listProducts({
      q: typeof params.q === "string" ? params.q : undefined,
      category: typeof params.category === "string" ? params.category : undefined,
      collection: typeof params.collection === "string" ? params.collection : undefined,
      sizes: toArray(params.sizes),
      colors: toArray(params.colors),
      minPrice: params.minPrice ? Number(params.minPrice) : undefined,
      maxPrice: params.maxPrice ? Number(params.maxPrice) : undefined,
      inStock: params.inStock === "1",
      onSale: params.onSale === "1",
      sort: (typeof params.sort === "string" ? params.sort : "latest") as
        | "latest" | "price_asc" | "price_desc" | "popularity" | "best_selling",
      page,
      limit: 12,
    }),
    getFacets(),
  ]);

  return (
    <>
      <PageHeader
        eyebrow="Winter 2026"
        title="Shop All"
        description="Every piece in the collection, from structured coats to everyday knitwear."
        breadcrumb={[{ label: "Shop" }]}
      />
      <div className="container-x pb-24">
        <Suspense fallback={<FiltersSkeleton />}>
          <ProductFilters facets={facets} total={result.total} />
        </Suspense>
        <div className="lg:pl-72">
          {result.products.length ? (
            <>
              <ProductGrid products={result.products} />
              <Pagination
                page={result.page}
                totalPages={result.totalPages}
                basePath="/shop"
                searchParams={params}
              />
            </>
          ) : (
            <EmptyState
              title="No products match these filters"
              description="Try removing a filter or searching for something else."
            />
          )}
        </div>
      </div>
    </>
  );
}

function FiltersSkeleton() {
  return (
    <div className="mb-8 flex items-center justify-between border-b border-line pb-4">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-8 w-32" />
    </div>
  );
}
