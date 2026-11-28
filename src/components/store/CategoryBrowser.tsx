"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface BrowserCategory {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  productCount?: number;
  children?: { _id: string; name: string; slug: string; image?: string }[];
}

export interface BrowserCollection {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  productCount?: number;
}

/**
 * Shop-by-category browser.
 *
 * A large editorial feature card leads, with the rest as a quiet grid. A left rail
 * lets shoppers filter by kind or jump into a collection. Everything is database
 * driven: images, names, links and counts all come from the admin.
 */
export function CategoryBrowser({
  categories,
  collections,
  counts = {},
}: {
  categories: BrowserCategory[];
  collections: BrowserCollection[];
  counts?: Record<string, number>;
}) {
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");

  const withMeta = categories.map((category) => ({
    ...category,
    productCount: counts[category.slug] ?? category.productCount ?? 0,
  }));

  const visible = withMeta.filter((category) => {
    const matchesQuery = category.name.toLowerCase().includes(query.toLowerCase());
    if (!matchesQuery) return false;
    if (filter === "all") return true;
    if (filter === "sub") return Boolean(category.children?.length);
    return category.children?.some((child) => child.slug.includes(filter)) ?? false;
  });

  return (
    <div className="grid gap-7 lg:grid-cols-[220px_1fr] lg:gap-14">
      {/* ── Left rail: kind filters + collections ── */}
      <aside className="min-w-0 lg:sticky lg:top-28 lg:self-start">
        {/* Mobile: the rail collapses to a single scrollable row so the images start immediately. */}
        <div className="lg:hidden">
          <div className="flex w-full gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {[
              ["all", `All (${withMeta.length})`],
              ["new", "New in"],
              ["best", "Best sellers"],
              ["sale", "On sale"],
              ["sub", "Subcategories"],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={cn(
                  "shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-[11.5px] transition-colors",
                  filter === key
                    ? "border-ink bg-ink text-ivory"
                    : "border-line text-muted hover:border-ink hover:text-ink",
                )}
              >
                {label}
              </button>
            ))}
          </div>
          {collections.length ? (
            <div className="mt-2 flex w-full gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {collections.map((collection) => (
                <Link
                  key={collection._id}
                  href={`/collections/${collection.slug}`}
                  className="shrink-0 whitespace-nowrap rounded-full border border-line px-3.5 py-1.5 text-[11.5px] text-muted"
                >
                  {collection.name}
                </Link>
              ))}
            </div>
          ) : null}
        </div>

        <div className="hidden lg:block">
          <p className="text-[9.5px] font-medium uppercase tracking-[0.22em] text-muted">Browse by</p>
          <ul className="mt-3 space-y-1">
            {[
              ["all", `All categories (${withMeta.length})`],
              ["new", "New in"],
              ["best", "Best sellers"],
              ["sale", "On sale"],
              ["sub", "Subcategories"],
            ].map(([key, label]) => (
              <li key={key}>
                <button
                  type="button"
                  onClick={() => setFilter(key)}
                  className={cn(
                    "w-full border-l-2 py-1.5 pl-3 text-left text-[12.5px] transition-colors",
                    filter === key
                      ? "border-brown font-medium text-ink"
                      : "border-transparent text-muted hover:text-ink",
                  )}
                >
                  {label}
                </button>
              </li>
            ))}
          </ul>

          {collections.length ? (
            <>
              <p className="mt-8 text-[9.5px] font-medium uppercase tracking-[0.22em] text-muted">Collections</p>
              <ul className="mt-3 space-y-1">
                {collections.map((collection) => (
                  <li key={collection._id}>
                    <Link
                      href={`/collections/${collection.slug}`}
                      className="block border-l-2 border-transparent py-1.5 pl-3 text-[12.5px] text-muted transition-colors hover:border-brown hover:text-ink"
                    >
                      {collection.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </div>
      </aside>

      {/* ── Right: feature card + grid ── */}
      <div className="min-w-0">
        <div className="mb-6 flex items-center justify-between gap-4">
          <label className="relative flex-1 sm:max-w-xs">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Find a category…"
              aria-label="Find a category"
              className="w-full border-b border-line bg-transparent py-2 text-[13px] outline-none placeholder:text-muted/80 focus:border-brown"
            />
          </label>
          <p className="shrink-0 text-[11px] uppercase tracking-[0.12em] text-muted">
            {visible.length} {visible.length === 1 ? "category" : "categories"}
          </p>
        </div>

        {visible.length === 0 ? (
          <div className="border border-dashed border-line py-20 text-center">
            <p className="font-serif text-xl">Nothing matches that</p>
            <p className="mt-2 text-[13px] text-muted">Try another word, or clear the filters.</p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setFilter("all");
              }}
              className="mt-5 border border-line px-4 py-2 text-[11px] uppercase tracking-[0.12em] hover:border-ink"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <>
            {/* Editorial feature — first match gets a wide card */}
            <FeatureCard category={visible[0]!} />

            <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
              {visible.slice(1).map((category) => (
                <CategoryCard key={category._id} category={category} />
              ))}
            </div>

            {/* Collections strip */}
            {collections.length ? (
              <div className="mt-14">
                <div className="mb-4 flex items-end justify-between">
                  <h2 className="font-serif text-xl">Curated collections</h2>
                  <Link href="/collections" className="link-underline text-[11px] uppercase tracking-[0.12em] text-muted hover:text-ink">
                    All collections
                  </Link>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
                  {collections.slice(0, 4).map((collection) => (
                    <Link
                      key={collection._id}
                      href={`/collections/${collection.slug}`}
                      className="group relative aspect-[4/5] overflow-hidden bg-beige"
                    >
                      {collection.image ? (
                        <Image
                          src={collection.image}
                          alt={collection.name}
                          fill
                          sizes="(max-width: 640px) 45vw, 22vw"
                          className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                        />
                      ) : null}
                      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-ink/80 via-ink/25 to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 p-3">
                        <p className="font-serif text-[15px] leading-tight text-ivory">{collection.name}</p>
                        <p className="mt-0.5 text-[10px] uppercase tracking-[0.14em] text-ivory/70">View</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}

function FeatureCard({ category }: { category: BrowserCategory }) {
  const count = category.productCount ?? 0;
  return (
    <Link
      href={`/categories/${category.slug}`}
      className="group grid overflow-hidden border border-line bg-ivory-deep/70 sm:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)]"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-beige sm:aspect-auto sm:min-h-[340px]">
        {category.image ? (
          <Image
            src={category.image}
            alt={category.name}
            fill
            priority
            sizes="(max-width: 640px) 100vw, 40vw"
            className="object-cover object-[center_30%] transition-transform duration-[900ms] group-hover:scale-[1.03]"
          />
        ) : null}
      </div>
      <div className="flex flex-col justify-between gap-6 p-6 sm:p-9">
        <div>
          <p className="text-[9.5px] uppercase tracking-[0.24em] text-brown">
            Featured · {count} {count === 1 ? "piece" : "pieces"}
          </p>
          <h2 className="mt-3 font-serif text-[clamp(1.7rem,3.2vw,2.6rem)] leading-[1.05]">
            {category.name}
          </h2>
          {category.description ? (
            <p className="mt-3 max-w-sm text-[13px] leading-relaxed text-muted">{category.description}</p>
          ) : null}
        </div>
        <span className="flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-ink">
          Shop {category.name}
          <ArrowUpRight size={14} strokeWidth={1.5} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </span>
      </div>
    </Link>
  );
}

function CategoryCard({ category }: { category: BrowserCategory }) {
  const count = category.productCount ?? 0;
  return (
    <div className="group">
      <Link href={`/categories/${category.slug}`} className="relative block aspect-[4/5] overflow-hidden bg-beige">
        {category.image ? (
          <Image
            src={category.image}
            alt={category.name}
            fill
            sizes="(max-width: 640px) 45vw, (max-width: 1024px) 33vw, 22vw"
            className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <span className="font-serif text-2xl text-muted">{category.name.slice(0, 1)}</span>
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-ink/80 via-ink/30 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-3">
          <p className="font-serif text-[14.5px] leading-tight text-ivory">{category.name}</p>
          <p className="mt-0.5 text-[9.5px] uppercase tracking-[0.14em] text-ivory/70">
            {count} {count === 1 ? "piece" : "pieces"}
          </p>
        </div>
      </Link>

      {/* Subcategories */}
      {category.children?.length ? (
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
          {category.children.slice(0, 4).map((child) => (
            <Link
              key={child._id}
              href={`/categories/${child.slug}`}
              className="text-[10.5px] text-muted underline-offset-4 hover:text-ink hover:underline"
            >
              {child.name}
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}
