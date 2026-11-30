import type { Metadata } from "next";
import { listProducts } from "@/services/products";
import { ProductGrid } from "@/components/products/ProductCard";
import { Pagination } from "@/components/products/Pagination";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Best Sellers",
  description: "The most-loved SNIGDHO FASHION pieces, ranked by real sales.",
  alternates: { canonical: "/best-sellers" },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function BestSellersPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const page = Math.max(1, Number(params.page ?? 1) || 1);
  const result = await listProducts({ sort: "best_selling", page, limit: 12 });

  return (
    <>
      <PageHeader eyebrow="Most loved" title="Best Sellers" description="Ranked by what our customers actually buy — updated automatically from real orders." breadcrumb={[{ label: "Best Sellers" }]} />
      <div className="container-x py-14">
        {result.products.length ? (
          <>
            <ProductGrid products={result.products} />
            <Pagination page={result.page} totalPages={result.totalPages} basePath="/best-sellers" searchParams={params} />
          </>
        ) : (
          <EmptyState title="No sales data yet" description="Best sellers appear once orders start coming in." />
        )}
      </div>
    </>
  );
}
