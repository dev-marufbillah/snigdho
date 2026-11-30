import type { Metadata } from "next";
import { listProducts } from "@/services/products";
import { ProductGrid } from "@/components/products/ProductCard";
import { Pagination } from "@/components/products/Pagination";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "New Arrivals",
  description: "The latest additions to the SNIGDHO FASHION winter collection.",
  alternates: { canonical: "/new-arrivals" },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function NewArrivalsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const page = Math.max(1, Number(params.page ?? 1) || 1);
  const result = await listProducts({ newArrival: true, sort: "latest", page, limit: 12 });
  const fallback = result.total === 0 ? await listProducts({ sort: "latest", page, limit: 12 }) : null;
  const data = result.total === 0 && fallback ? fallback : result;

  return (
    <>
      <PageHeader eyebrow="Just in" title="New Arrivals" description="The newest pieces in the collection, added as the season unfolds." breadcrumb={[{ label: "New Arrivals" }]} />
      <div className="container-x py-14">
        {data.products.length ? (
          <>
            <ProductGrid products={data.products} />
            <Pagination page={data.page} totalPages={data.totalPages} basePath="/new-arrivals" searchParams={params} />
          </>
        ) : (
          <EmptyState title="No new arrivals yet" description="New pieces will appear here as soon as they are published." />
        )}
      </div>
    </>
  );
}
