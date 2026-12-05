import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ProductGrid } from "@/components/products/ProductCard";
import { SectionHeading } from "@/components/ui";
import { cn } from "@/lib/utils";
import type { ProductCardData } from "@/types";

export interface SectionCollectionCard {
  _id: string;
  name: string;
  slug: string;
  banner: string;
  description: string;
}

export interface SectionCategoryCard {
  _id: string;
  name: string;
  slug: string;
  image?: string;
  productCount: number;
  children: { _id: string; name: string; slug: string }[];
}

/**
 * The Men's / Women's shop floor.
 *
 * Deliberately the same visual language as the rest of the storefront — one editorial
 * banner, a category rail, then the newest pieces — so the two shops feel like two
 * rooms of the same house rather than two different websites.
 */
export function SectionShop({
  section,
  title,
  tagline,
  banner,
  categories,
  newArrivals,
  bestSellers,
  totalProducts,
  collections = [],
}: {
  section: "men" | "women";
  collections?: SectionCollectionCard[];
  title: string;
  tagline: string;
  banner: string;
  categories: SectionCategoryCard[];
  newArrivals: ProductCardData[];
  bestSellers: ProductCardData[];
  totalProducts: number;
}) {
  const other = section === "men" ? { href: "/women", label: "Women's Fashion" } : { href: "/men", label: "Men's Fashion" };

  return (
    <div className="pb-20">
      {/* ── Banner ── */}
      <section className="relative">
        <div className="relative h-[46vh] min-h-[320px] w-full overflow-hidden bg-beige md:h-[58vh]">
          {banner ? (
            <Image
              src={banner}
              alt={title}
              fill
              priority
              sizes="100vw"
              className="object-cover object-top"
            />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/25 to-ink/10" />
          <div className="container-x absolute inset-x-0 bottom-0 pb-10 md:pb-14">
            <p className="eyebrow text-ivory/70">{tagline}</p>
            <h1 className="mt-2 font-serif text-[clamp(2rem,5vw,3.4rem)] leading-[1.05] text-ivory">{title}</h1>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                href={`${section === "men" ? "/men" : "/women"}?sort=latest`}
                className="inline-flex items-center gap-2 bg-ivory px-5 py-2.5 text-[11px] uppercase tracking-[0.16em] text-ink transition-colors hover:bg-beige"
              >
                Shop {section === "men" ? "men's" : "women's"} new in
                <ArrowRight size={13} />
              </Link>
              <Link
                href={other.href}
                className="inline-flex items-center gap-2 border border-ivory/40 px-5 py-2.5 text-[11px] uppercase tracking-[0.16em] text-ivory transition-colors hover:border-ivory"
              >
                {other.label}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="container-x">
        {/* ── Category rail ── */}
        {categories.length ? (
          <section className="py-12 md:py-16">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <SectionHeading
                align="left"
                eyebrow="Browse"
                title={`${section === "men" ? "Men's Fashion" : "Women's Fashion"} categories`}
                subtitle={`${categories.length} ${categories.length === 1 ? "category" : "categories"} · ${totalProducts} ${totalProducts === 1 ? "piece" : "pieces"}`}
              />
              <Link
                href="/categories"
                className="mb-10 hidden text-[11px] uppercase tracking-[0.16em] text-ink-soft underline underline-offset-4 hover:text-ink md:block"
              >
                All categories
              </Link>
            </div>

            <div className="-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-5 [&::-webkit-scrollbar]:hidden">
              {categories.map((category) => (
                <Link
                  key={category._id}
                  href={`/categories/${category.slug}`}
                  className={cn(
                    "group relative block w-[46%] shrink-0 snap-start overflow-hidden bg-beige sm:w-auto",
                    "aspect-[4/5]",
                  )}
                >
                  {category.image ? (
                    <Image
                      src={category.image}
                      alt={category.name}
                      fill
                      sizes="(max-width: 640px) 46vw, 20vw"
                      className="object-cover transition-transform duration-[900ms] group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-ivory-deep">
                      <span className="font-serif text-lg text-muted">{category.name}</span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/60 via-ink/5 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-3.5">
                    <h3 className="text-[13px] font-medium tracking-wide text-ivory">{category.name}</h3>
                    <span className="mt-1 flex items-center gap-1 text-[10px] uppercase tracking-[0.16em] text-ivory/75">
                      {category.productCount} {category.productCount === 1 ? "piece" : "pieces"} <ArrowRight size={11} />
                    </span>
                    {category.children.length ? (
                      <p className="mt-1 truncate text-[10.5px] text-ivory/60">
                        {category.children.map((child) => child.name).join(" · ")}
                      </p>
                    ) : null}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {/* ── Collections (edits) for this shop ── */}
        {collections.length ? (
          <section className="border-t border-line py-12 md:py-16">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <SectionHeading
                align="left"
                eyebrow="Curated"
                title="Shop the edits"
                subtitle={`${collections.length} ${collections.length === 1 ? "collection" : "collections"} from ${title}`}
              />
              <Link
                href="/collections"
                className="mb-10 hidden text-[11px] uppercase tracking-[0.16em] text-ink-soft underline underline-offset-4 hover:text-ink md:block"
              >
                All collections
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {collections.map((collection) => (
                <Link
                  key={collection._id}
                  href={`/collections/${collection.slug}`}
                  className="group relative block aspect-[16/9] overflow-hidden bg-beige"
                >
                  {collection.banner ? (
                    <Image
                      src={collection.banner}
                      alt={collection.name}
                      fill
                      sizes="(max-width: 640px) 100vw, 50vw"
                      className="object-cover transition-transform duration-[900ms] group-hover:scale-105"
                    />
                  ) : null}
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/15 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4">
                    <div className="min-w-0">
                      <h3 className="truncate font-serif text-lg text-ivory">{collection.name}</h3>
                      {collection.description ? (
                        <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-relaxed text-ivory/75">
                          {collection.description}
                        </p>
                      ) : null}
                    </div>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-ivory/40 text-ivory transition-colors group-hover:bg-ivory group-hover:text-ink">
                      <ArrowRight size={14} />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {/* ── New in ── */}
        {newArrivals.length ? (
          <section className="border-t border-line py-12 md:py-16">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
              <SectionHeading align="left" eyebrow="Just in" title="New arrivals" subtitle="" />
              <Link
                href={`/${section}`}
                className="mb-10 text-[11px] uppercase tracking-[0.16em] text-ink-soft underline underline-offset-4 hover:text-ink"
              >
                View all
              </Link>
            </div>
            <ProductGrid products={newArrivals} />
          </section>
        ) : null}

        {/* ── Best sellers ── */}
        {bestSellers.length ? (
          <section className="border-t border-line py-12 md:py-16">
            <SectionHeading align="left" eyebrow="Most loved" title="Best sellers" subtitle="" />
            <ProductGrid products={bestSellers} />
          </section>
        ) : null}

        {!newArrivals.length && !bestSellers.length ? (
          <div className="border border-line bg-white/60 px-6 py-16 text-center">
            <p className="font-serif text-xl">Nothing here yet</p>
            <p className="mt-2 text-sm text-muted">
              Pieces for {title} land soon. In the meantime, browse{" "}
              <Link href="/shop" className="text-brown underline">
                everything in store
              </Link>
              .
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
