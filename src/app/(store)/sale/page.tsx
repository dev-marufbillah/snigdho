import type { Metadata } from "next";
import { listProducts } from "@/services/products";
import { ProductGrid } from "@/components/products/ProductCard";
import { Pagination } from "@/components/products/Pagination";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Sale",
  description: "Reduced winter pieces — while stock lasts.",
  alternates: { canonical: "/sale" },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function SalePage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const page = Math.max(1, Number(params.page ?? 1) || 1);
  const result = await listProducts({ onSale: true, sort: "latest", page, limit: 12 });

  return (
    <>
      <PageHeader eyebrow="Limited time" title="Sale" description="Considered pieces at reduced prices. No codes needed — the discount is already applied." breadcrumb={[{ label: "Sale" }]} />
      <div className="container-x py-14">
        {result.products.length ? (
          <>
            <ProductGrid products={result.products} />
            <Pagination page={result.page} totalPages={result.totalPages} basePath="/sale" searchParams={params} />
          </>
        ) : (
          <EmptyState title="No offers right now" description="Set a compare-at price on a product in the admin dashboard to list it here." />
        )}
      </div>
    </>
  );
}
