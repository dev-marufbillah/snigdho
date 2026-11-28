import type { Metadata } from "next";
import Link from "next/link";
import { listProducts } from "@/services/products";
import { getMenuData } from "@/services/content";
import { ProductGrid } from "@/components/products/ProductCard";
import { Pagination } from "@/components/products/Pagination";
import { SearchPalette } from "@/components/search/SearchPalette";
import { EmptyState } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Search",
  robots: { index: false, follow: true },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : "";
  const page = Math.max(1, Number(params.page ?? 1) || 1);

  const [result, menu] = await Promise.all([
    q
      ? listProducts({ q, sort: "popularity", page, limit: 12 })
      : Promise.resolve({ products: [], total: 0, page: 1, totalPages: 1, limit: 12 }),
    getMenuData(),
  ]);

  // Category / collection matches for this term, so a search is more than a list.
  const term = q.trim().toLowerCase();
  const matchedCategories = term
    ? menu.categories.filter((category) => category.name.toLowerCase().includes(term)).slice(0, 4)
    : [];
  const matchedCollections = term
    ? menu.collections.filter((collection) => collection.name.toLowerCase().includes(term)).slice(0, 3)
    : [];

  return (
    <div className="pt-28 md:pt-36">
      <header className="border-b border-line bg-ivory-deep/50">
        <div className="container-x pb-9 pt-8 md:pb-12">
          <p className="text-[9.5px] uppercase tracking-[0.26em] text-muted">Search</p>
          <h1 className="mt-3 font-serif text-[clamp(1.7rem,3.6vw,2.6rem)] leading-tight">
            {q ? <>Results for &ldquo;{q}&rdquo;</> : "What are you looking for?"}
          </h1>
          <div className="mt-6 max-w-2xl">
            <SearchPalette
              categories={menu.categories}
              collections={menu.collections}
              initialQuery={q}
              variant="inline"
            />
          </div>
        </div>
      </header>

      <div className="container-x py-12">
        {matchedCategories.length || matchedCollections.length ? (
          <div className="mb-10 flex flex-wrap gap-2">
            {matchedCategories.map((category) => (
              <Link
                key={category._id}
                href={`/categories/${category.slug}`}
                className="border border-line px-3 py-1.5 text-[11.5px] text-ink-soft transition-colors hover:border-ink hover:text-ink"
              >
                {category.name}
                <span className="ml-1.5 text-[10px] text-muted">{category.productCount}</span>
              </Link>
            ))}
            {matchedCollections.map((collection) => (
              <Link
                key={collection._id}
                href={`/collections/${collection.slug}`}
                className="border border-line px-3 py-1.5 text-[11.5px] text-ink-soft transition-colors hover:border-ink hover:text-ink"
              >
                {collection.name}
              </Link>
            ))}
          </div>
        ) : null}

        {result.total > 0 ? (
          <>
            <p className="mb-8 text-[12px] text-muted">
              {result.total} {result.total === 1 ? "product" : "products"} found
            </p>
            <ProductGrid products={result.products} />
            <Pagination page={result.page} totalPages={result.totalPages} basePath="/search" searchParams={params} />
          </>
        ) : q ? (
          <EmptyState
            title="No matches found"
            description="Try a different word — for example “coat”, “sweater” or “scarf”."
          />
        ) : (
          <div>
            <p className="mb-6 text-[12px] uppercase tracking-[0.16em] text-muted">Browse categories</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {menu.categories.map((category) => (
                <Link
                  key={category._id}
                  href={`/categories/${category.slug}`}
                  className="group flex items-center gap-3 border border-line p-3 transition-colors hover:border-ink/40"
                >
                  <span className="relative h-14 w-12 shrink-0 overflow-hidden bg-beige">
                    {category.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={category.image} alt="" className="h-full w-full object-cover" />
                    ) : null}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-serif text-[14px]">{category.name}</span>
                    <span className="block text-[10px] uppercase tracking-[0.14em] text-muted">
                      {category.productCount} {category.productCount === 1 ? "piece" : "pieces"}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
