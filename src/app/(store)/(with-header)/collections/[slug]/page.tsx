import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connectDB } from "@/lib/db/connect";
import { Collection, type ICollection } from "@/models";
import { listProducts } from "@/services/products";
import { ProductGrid } from "@/components/products/ProductCard";
import { Pagination } from "@/components/products/Pagination";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/ui";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

async function getCollection(slug: string) {
  await connectDB();
  return Collection.findOne({ slug, isActive: true }).lean<ICollection>();
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const collection = await getCollection(slug);
  if (!collection) return { title: "Collection not found" };
  return {
    title: collection.metaTitle || collection.name,
    description:
      collection.metaDescription || collection.description || `Shop the ${collection.name} collection.`,
    alternates: { canonical: `/collections/${collection.slug}` },
  };
}

export default async function CollectionPage({ params, searchParams }: Params) {
  const { slug } = await params;
  const query = await searchParams;
  const collection = await getCollection(slug);
  if (!collection) notFound();

  const page = Math.max(1, Number(query.page ?? 1) || 1);
  const result = await listProducts({
    collection: slug,
    sort: (typeof query.sort === "string" ? query.sort : "latest") as
      | "latest" | "price_asc" | "price_desc" | "popularity" | "best_selling",
    page,
    limit: 12,
  });

  return (
    <>
      <PageHeader
        eyebrow="Collection"
        title={collection.name}
        description={collection.description || undefined}
        breadcrumb={[{ label: "Collections", href: "/collections" }, { label: collection.name }]}
      />
      <div className="container-x py-14">
        {result.products.length ? (
          <>
            <ProductGrid products={result.products} />
            <Pagination page={result.page} totalPages={result.totalPages} basePath={`/collections/${slug}`} searchParams={query} />
          </>
        ) : (
          <EmptyState
            title="This collection is being curated"
            description="Products assigned to this collection will appear here."
          />
        )}
      </div>
    </>
  );
}
