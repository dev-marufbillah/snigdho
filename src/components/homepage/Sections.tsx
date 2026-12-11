import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Quote, Star } from "lucide-react";
import { ProductGrid } from "@/components/products/ProductCard";
import { SectionHeading } from "@/components/ui";
import { NewsletterForm } from "@/components/homepage/NewsletterForm";
import { cn, formatBDT } from "@/lib/utils";
import type { BannerPlacement, CategoryCardData, CollectionCardData, ProductCardData } from "@/types";
import type { IHomepageSection } from "@/models";

export interface SectionData {
  newArrivals: ProductCardData[];
  bestSellers: ProductCardData[];
  specialOffers: ProductCardData[];
  categories: CategoryCardData[];
  collections: CollectionCardData[];
  banners: BannerPlacement[];
  testimonials: { _id: string; name: string; location: string; quote: string; rating: number }[];
}

function SectionShell({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  /* Every section is a reveal target; its `[data-reveal-child]` blocks follow in sequence. */
  return (
    <section data-reveal className={cn("container-x py-16 md:py-24", className)}>
      {children}
    </section>
  );
}

/**
 * Fallback cap when the homepage section has no `limit` of its own. The strip used to render up to
 * 24 tiles *and* a "view all" card, so on a 6-column grid that card sat alone on a fresh row with
 * five empty slots beside it — the ragged block the owner reported. 12 = two clean desktop rows.
 */
const STRIP_FALLBACK_LIMIT = 12;

export function CategoryStrip({
  categories,
  limit,
  eyebrow = "Browse",
  title = "Shop by Category",
  subtitle = "Layers for every occasion — from structured coats to everyday knitwear.",
}: {
  categories: CategoryCardData[];
  /** Homepage section limit from Admin → Homepage. */
  limit?: number;
  eyebrow?: string;
  title?: string;
  subtitle?: string;
}) {
  if (!categories.length) return null;

  /*
   * Two things matter for how this grid reads:
   *
   *  1. No duplicate tiles, and categories that actually have a photograph come first — a tile with
   *     no image falls back to a warm block, so a row of them looks broken.
   *  2. Never leave a hole. The grid is 3 wide on tablet and 6 on desktop, so the number of tiles is
   *     rounded down to a full desktop row (or a full tablet row below that). Otherwise the last row
   *     ends half-empty — and the "view all" card this strip used to append always landed alone with
   *     five blank slots beside it. The "All categories (+N)" link in the heading covers that job.
   */
  const seen = new Set<string>();
  const ordered = [...categories]
    .filter((category) => {
      const key = category.slug || category._id;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => Number(Boolean(b.image)) - Number(Boolean(a.image)));

  const cap = Math.max(1, limit ?? STRIP_FALLBACK_LIMIT);
  const fullRows = (tiles: number, columns: number) => tiles - (tiles % columns);
  let count = fullRows(Math.min(ordered.length, cap), 6);
  if (count === 0) count = fullRows(Math.min(ordered.length, cap), 3);
  if (count === 0) count = Math.min(ordered.length, cap);
  const visible = ordered.slice(0, count);
  const hiddenCount = Math.max(0, ordered.length - visible.length);

  return (
    <SectionShell>
      <SectionHeading
        eyebrow={eyebrow}
        title={title}
        subtitle={
          subtitle ||
          "Layers for every occasion — from structured coats to everyday knitwear."
        }
        action={
          <Link
            href="/categories"
            className="group inline-flex items-center gap-1.5 border-b border-ink/25 pb-0.5 text-[11px] uppercase tracking-[0.16em] text-ink-soft transition-colors hover:border-ink hover:text-ink"
          >
            All categories
            {hiddenCount > 0 ? ` (+${hiddenCount})` : ""}
            <ArrowRight size={12} className="transition-transform group-hover:translate-x-0.5" />
          </Link>
        }
      />

      {/* Mobile: a swipeable rail so the section never overflows the screen. */}
      <div className="-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:hidden [&::-webkit-scrollbar]:hidden">
        {visible.map((category) => (
          <Link
            key={category._id}
            href={`/categories/${category.slug}`}
            className="group relative block aspect-[4/5] w-[46%] shrink-0 snap-start overflow-hidden bg-beige"
          >
            <CategoryTileImage category={category} mobile />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/55 via-ink/5 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-3.5">
              <h3 className="text-[13px] font-medium tracking-wide text-ivory">{category.name}</h3>
              <span className="mt-1 flex items-center gap-1 text-[10px] uppercase tracking-[0.16em] text-ivory/75">
                Explore <ArrowRight size={11} />
              </span>
            </div>
          </Link>
        ))}
      </div>

      {/* Tablet / desktop: full grid, every active category reachable. */}
      <div className="hidden gap-4 sm:grid sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        {visible.map((category) => (
          <Link
            key={category._id}
            href={`/categories/${category.slug}`}
            data-reveal-child
            data-tilt="tile"
            className="group relative block aspect-[4/5] overflow-hidden bg-beige"
          >
            <div className="absolute inset-0" data-unmask>
              <CategoryTileImage category={category} />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-ink/55 via-ink/5 to-transparent" />
            {/* Hairline frame inset from the photo edge — Longines frames every picture this way. */}
            <span className="pointer-events-none absolute inset-2 border border-ivory/0 transition-colors duration-500 group-hover:border-ivory/45" aria-hidden />
            <div className="absolute inset-x-0 bottom-0 p-4">
              <h3 className="text-sm font-medium tracking-wide text-ivory">{category.name}</h3>
              <span className="mt-1 flex items-center gap-1 text-[10px] uppercase tracking-[0.16em] text-ivory/75">
                Explore <ArrowRight size={11} />
              </span>
            </div>
          </Link>
        ))}

      </div>
    </SectionShell>
  );
}

function CategoryTileImage({
  category,
  mobile,
}: {
  category: CategoryCardData;
  mobile?: boolean;
}) {
  if (!category.image) {
    /*
     * No photograph in the admin yet. A warm neutral block reads as "this tile has no art" instead
     * of a washed-out card with the name printed twice (the gradient overlay below prints it).
     */
    return (
      <div className="flex h-full items-center justify-center bg-[linear-gradient(150deg,#efe7da_0%,#e7ddcc_55%,#ded2be_100%)]">
        <span aria-hidden className="h-px w-8 bg-brown/25" />
      </div>
    );
  }
  return (
    <Image
      src={category.image}
      alt={category.name}
      fill
      sizes={mobile ? "46vw" : "(max-width: 768px) 50vw, 16vw"}
      className="object-cover transition-transform duration-[900ms] group-hover:scale-105"
    />
  );
}

export function ProductSection({
  eyebrow,
  title,
  subtitle,
  products,
  href,
  tone = "ivory",
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  products: ProductCardData[];
  href: string;
  tone?: "ivory" | "beige";
}) {
  if (!products.length) {
    return (
      <SectionShell className={tone === "beige" ? "bg-ivory-deep" : undefined}>
        <SectionHeading eyebrow={eyebrow} title={title} subtitle={subtitle} />
        <p className="text-center text-sm text-muted">
          No products yet. Publish products from the admin dashboard to see them here.
        </p>
      </SectionShell>
    );
  }
  return (
    <SectionShell className={tone === "beige" ? "bg-ivory-deep" : undefined}>
      <div className="mb-10 flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
        <SectionHeading eyebrow={eyebrow} title={title} subtitle={subtitle} align="left" />
        <Link
          href={href}
          className="group mb-2 inline-flex items-center gap-2 border-b border-ink/30 pb-1 text-[11px] font-medium uppercase tracking-[0.18em] text-ink transition-colors hover:border-ink"
        >
          View all
          <ArrowRight size={13} className="transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
      <ProductGrid products={products} />
    </SectionShell>
  );
}

export function BannerBlock({ banner }: { banner: BannerPlacement }) {
  return (
    <section
      aria-label={banner.title}
      className="container-x py-14 md:py-20"
      data-reveal
      data-tilt="banner"
      data-3d-card
    >
      <div
        className="grid items-stretch gap-0 overflow-hidden bg-[#3f3a35] md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]"
        style={{ boxShadow: "0 40px 70px -60px rgba(28,25,23,0.75)" }}
      >
        <div className="flex flex-col justify-center px-7 py-14 md:px-14 md:py-20">
          {banner.subtitle ? (
            <p className="text-[10px] font-medium uppercase tracking-[0.34em] text-ivory/65">{banner.subtitle}</p>
          ) : null}
          <h2 className="mt-5 font-serif text-[clamp(2rem,4.4vw,3.2rem)] font-normal leading-[1.02] text-ivory">
            {/* Word-by-word rise, the same gesture as the hero headline. */}
            {banner.title.split(" ").map((word, i) => (
              <span key={`${word}-${i}`} className="word-rise">
                <span style={{ animationDelay: `${i * 70}ms` }}>
                  {word}
                  {i < banner.title.split(" ").length - 1 ? "\u00A0" : ""}
                </span>
              </span>
            ))}
          </h2>
          {banner.description ? (
            <p className="mt-5 max-w-sm text-[13.5px] leading-[1.85] text-ivory/75">{banner.description}</p>
          ) : null}
          {banner.ctaLabel && banner.ctaUrl ? (
            <Link
              href={banner.ctaUrl}
              className="group mt-10 inline-flex h-[52px] w-fit items-center justify-between gap-10 bg-ivory pl-7 pr-5 text-[11px] font-medium uppercase tracking-[0.16em] text-ink transition-colors hover:bg-white"
            >
              {banner.ctaLabel}
              <ArrowRight size={15} strokeWidth={1.6} className="transition-transform group-hover:translate-x-1" />
            </Link>
          ) : null}
        </div>
        <div className="relative min-h-[280px] overflow-hidden md:min-h-[460px]">
          {/* Slight counter-drift: the photo trails the copy panel as the banner crosses the screen. */}
          <div className="absolute inset-0" data-parallax="0.09" data-scroll-zoom data-unmask>
            <Image
              src={banner.image}
              alt={banner.title}
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover object-[center_25%]"
            />
          </div>
          {/* Caption rail, pinned bottom-left of the photo like Longines' "Read more" bracket.
              It rides its own plane (`hero-3d-badge`) so it separates from the photo on pointer move. */}
          <div className="hero-3d-badge pointer-events-none absolute bottom-6 left-6 z-10">
            <div className="curve-frame border border-ivory/35 px-4 py-2.5">
              <p className="text-[8.5px] uppercase tracking-[0.32em] text-ivory/70">The Edit</p>
              <p className="mt-0.5 font-serif text-[13px] text-ivory/95">{banner.title}</p>
            </div>
          </div>
          {/* the image bleeds into the copy panel on the left */}
          <div className="pointer-events-none absolute inset-y-0 left-0 hidden w-24 bg-gradient-to-r from-[#3f3a35] to-transparent md:block" />
        </div>
      </div>
    </section>
  );
}

export function CollectionsBlock({ collections }: { collections: CollectionCardData[] }) {
  if (!collections.length) return null;
  const [lead, ...rest] = collections;
  return (
    <SectionShell>
      <SectionHeading
        eyebrow="Curated"
        title="Featured Collections"
        subtitle="Considered edits for the season — each piece chosen to layer effortlessly."
      />

      {/* Large, image-led: one tall lead card beside two stacked cards. */}
      <div className="grid gap-4 lg:grid-cols-2">
        {lead ? (
          <Link
            href={`/collections/${lead.slug}`}
            data-tilt="tile"
            data-reveal-child
            className="group relative block aspect-[4/5] overflow-hidden bg-beige lg:aspect-auto lg:min-h-[620px]"
          >
            {lead.banner ? (
              <div className="absolute inset-0" data-unmask>
                <Image
                  src={lead.banner}
                  alt={lead.name}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover transition-transform duration-[1100ms] group-hover:scale-[1.04]"
                />
              </div>
            ) : null}
            <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-ink/80 via-ink/25 to-transparent" />
            {/* Numbered rail, top-right — Longines' editorial index marker. */}
            <span className="pointer-events-none absolute right-6 top-6 font-serif text-[12px] tracking-[0.24em] text-ivory/80 md:right-8 md:top-7">
              01
            </span>
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-6 md:p-8">
              <div>
                <p className="text-[9.5px] uppercase tracking-[0.24em] text-ivory/70">Featured edit</p>
                <h3 className="mt-2 font-serif text-[clamp(1.5rem,2.6vw,2.2rem)] leading-tight text-ivory">
                  {lead.name.split(" ").map((word, i) => (
                    <span key={`${word}-${i}`} className="word-rise">
                      <span style={{ animationDelay: `${i * 70}ms` }}>
                        {word}
                        {i < lead.name.split(" ").length - 1 ? "\u00A0" : ""}
                      </span>
                    </span>
                  ))}
                </h3>
                {lead.description ? (
                  <p className="mt-2 max-w-sm text-[12.5px] leading-relaxed text-ivory/80">{lead.description}</p>
                ) : null}
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-ivory/45 text-ivory transition-colors group-hover:bg-ivory group-hover:text-ink">
                <ArrowUpRight size={16} strokeWidth={1.5} />
              </span>
            </div>
          </Link>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          {rest.slice(0, 2).map((collection) => (
            <Link
              key={collection._id}
              href={`/collections/${collection.slug}`}
              data-tilt="tile"
              data-reveal-child
              className="group relative block aspect-[16/11] overflow-hidden bg-beige lg:aspect-[16/9]"
            >
              {collection.banner ? (
                <div className="absolute inset-0" data-unmask>
                  <Image
                    src={collection.banner}
                    alt={collection.name}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 40vw"
                    className="object-cover transition-transform duration-[1000ms] group-hover:scale-[1.04]"
                  />
                </div>
              ) : null}
              <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-ink/80 via-ink/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5 md:p-6">
                <div>
                  <h3 className="font-serif text-xl text-ivory md:text-2xl">{collection.name}</h3>
                  {collection.description ? (
                    <p className="mt-1 line-clamp-2 max-w-xs text-[12px] text-ivory/75">{collection.description}</p>
                  ) : null}
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-ivory/40 text-ivory transition-colors group-hover:bg-ivory group-hover:text-ink">
                  <ArrowRight size={15} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>

      <div className="mt-10 flex justify-center">
        <Link
          href="/collections"
          className="inline-flex h-12 items-center gap-3 border border-line px-7 text-[11px] uppercase tracking-[0.16em] text-ink transition-colors hover:border-ink hover:bg-ink hover:text-ivory"
        >
          All collections
          <ArrowRight size={14} strokeWidth={1.6} />
        </Link>
      </div>
    </SectionShell>
  );
}

export function OffersBlock({ products }: { products: ProductCardData[] }) {
  if (!products.length) return null;
  return (
    <SectionShell className="bg-ivory-deep">
      <div className="mb-10 flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
        <SectionHeading
          eyebrow="Limited Time"
          title="Special Offers"
          subtitle="Selected pieces at considered prices — while stock lasts."
          align="left"
        />
        <Link
          href="/sale"
          className="mb-2 inline-flex items-center gap-2 border-b border-ink/30 pb-1 text-[11px] font-medium uppercase tracking-[0.18em] transition-colors hover:border-ink"
        >
          All offers <ArrowRight size={13} />
        </Link>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {products.slice(0, 4).map((product) => (
          <Link
            key={product._id}
            href={`/product/${product.slug}`}
            className="group flex gap-4 bg-ivory p-3 transition-shadow hover:shadow-[0_18px_40px_-30px_rgba(28,25,23,0.6)]"
          >
            <div className="relative h-28 w-24 shrink-0 overflow-hidden bg-beige">
              {product.images[0] ? (
                <Image src={product.images[0]} alt={product.name} fill sizes="96px" className="object-cover" />
              ) : null}
            </div>
            <div className="flex flex-1 flex-col justify-center">
              <h3 className="text-[13px] font-medium leading-snug">{product.name}</h3>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span className="text-[13px] font-medium">{formatBDT(product.price)}</span>
                {product.compareAtPrice ? (
                  <span className="text-[11px] text-muted line-through">{formatBDT(product.compareAtPrice)}</span>
                ) : null}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </SectionShell>
  );
}

export function TestimonialsBlock({
  testimonials,
}: {
  testimonials: { _id: string; name: string; location: string; quote: string; rating: number }[];
}) {
  if (!testimonials.length) return null;
  return (
    <SectionShell>
      <SectionHeading eyebrow="Kind Words" title="Loved by our customers" />
      <div className="grid gap-5 md:grid-cols-3">
        {testimonials.slice(0, 3).map((t) => (
          <figure key={t._id} className="flex flex-col border border-line bg-white/50 p-6">
            <Quote size={20} className="text-sand" />
            <blockquote className="mt-4 flex-1 text-[13.5px] leading-relaxed text-ink-soft">
              {t.quote}
            </blockquote>
            <div className="mt-5 flex items-center gap-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  size={12}
                  className={i < t.rating ? "fill-brown text-brown" : "text-line"}
                />
              ))}
            </div>
            <figcaption className="mt-3 text-[11px] uppercase tracking-[0.16em] text-muted">
              {t.name}
              {t.location ? ` · ${t.location}` : ""}
            </figcaption>
          </figure>
        ))}
      </div>
    </SectionShell>
  );
}

/** Renders a homepage section based on its CMS type. */
export function HomeSection({
  section,
  data,
}: {
  section: IHomepageSection;
  data: SectionData;
}) {
  switch (section.type) {
    case "featured_categories":
      return (
        <CategoryStrip
          eyebrow={section.subtitle || "Browse"}
          title={section.title || "Shop by Category"}
          limit={section.limit}
          categories={
            section.categories?.length
              ? data.categories.filter((c) => section.categories.map(String).includes(c._id))
              : data.categories
          }
        />
      );
    case "new_arrivals":
      return (
        <ProductSection
          eyebrow={section.subtitle || "Just In"}
          title={section.title || "New Arrivals"}
          products={
            section.products?.length
              ? data.newArrivals.filter((p) => section.products.map(String).includes(p._id))
              : data.newArrivals
          }
          href="/new-arrivals"
        />
      );
    case "best_sellers":
      return (
        <ProductSection
          eyebrow={section.subtitle || "Most Loved"}
          title={section.title || "Best Sellers"}
          products={
            section.products?.length
              ? data.bestSellers.filter((p) => section.products.map(String).includes(p._id))
              : data.bestSellers
          }
          href="/best-sellers"
          tone="beige"
        />
      );
    case "banner":
      return data.banners[0] ? <BannerBlock banner={data.banners[0]} /> : null;
    case "featured_collections":
      return (
        <CollectionsBlock
          collections={
            section.collections?.length
              ? data.collections.filter((c) => section.collections.map(String).includes(c._id))
              : data.collections
          }
        />
      );
    case "special_offers":
      return <OffersBlock products={data.specialOffers} />;
    case "testimonials":
      return <TestimonialsBlock testimonials={data.testimonials} />;
    case "newsletter":
      return (
        <SectionShell className="bg-ivory-deep">
          <NewsletterForm
            heading={section.title || "Join the Snigdho Circle"}
            description={section.subtitle || "Early access to new collections and private offers."}
          />
        </SectionShell>
      );
    default:
      return null;
  }
}
