import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getProductBySlug, getRelatedProducts, getCategoryIdBySlug } from "@/services/products";
import { connectDB } from "@/lib/db/connect";
import { Review, User } from "@/models";
import { getCustomerSession, type SessionPayload } from "@/lib/auth/session";
import { ProductGallery } from "@/components/products/ProductGallery";
import { BuyBox } from "@/components/products/BuyBox";
import { ProductGrid } from "@/components/products/ProductCard";
import { ReviewSection, type ReviewItem } from "@/components/products/ReviewSection";
import { RecordRecentlyViewed } from "@/components/products/RecentlyViewed";
import { RecentlyViewedRail } from "@/components/products/RecentlyViewedRail";
import { ShareProduct } from "@/components/products/ShareProduct";
import { getCachedSiteSettings } from "@/services/settings";
import { ChevronRight } from "lucide-react";
import { EmptyState } from "@/components/ui";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Product not found" };
  return {
    title: product.metaTitle || product.name,
    description: product.metaDescription || product.shortDescription || product.description.slice(0, 200),
    alternates: { canonical: `/product/${product.slug}` },
    openGraph: {
      title: product.name,
      description: product.shortDescription || product.metaDescription,
      images: product.images.length ? product.images : undefined,
      type: "website",
    },
  };
}

export default async function ProductPage({ params }: Params) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  /*
   * A draft / unpublished product must answer 404, not 200 with an error screen: search engines
   * and the shop's own link checker both read the status code, and a soft 404 keeps a deleted
   * product "live" for weeks. `notFound()` alone renders the boundary with whatever code the
   * dynamic route defaulted to.
   */
  if (!product) notFound();

  const categoryId = product.categorySlug ? await getCategoryIdBySlug(product.categorySlug) : undefined;

  const session: SessionPayload | null = await getCustomerSession();
  /* Only for the share sheet's WhatsApp hint — cached, so it costs nothing per request. */
  const siteSettings = await getCachedSiteSettings();

  const [related, reviews, wishlistIds] = await Promise.all([
    getRelatedProducts(product._id, categoryId, 4),
    (async () => {
      await connectDB();
      return Review.find({ product: product._id, isApproved: true })
        .sort({ createdAt: -1 })
        .limit(20)
        .lean<{ _id: string; name: string; rating: number; title?: string; comment: string; createdAt: Date }[]>();
    })(),
    (async (): Promise<string[]> => {
      if (!session) return [];
      await connectDB();
      const user = await User.findById(session.sub).select("wishlist").lean<{ wishlist: unknown[] }>();
      return (user?.wishlist ?? []).map(String);
    })(),
  ]);

  const reviewItems: ReviewItem[] = reviews.map((r: { _id: string; name: string; rating: number; title?: string; comment: string; createdAt: Date }) => ({
    _id: String(r._id),
    name: r.name,
    rating: r.rating,
    title: r.title,
    comment: r.comment,
    createdAt: new Date(r.createdAt).toISOString(),
  }));

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: product.images,
    description: product.description.slice(0, 500),
    sku: product.sku,
    brand: { "@type": "Brand", name: "SNIGDHO FASHION" },
    offers: {
      "@type": "Offer",
      priceCurrency: "BDT",
      price: product.price,
      availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
    ...(product.ratingCount > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.ratingAverage,
            reviewCount: product.ratingCount,
          },
        }
      : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <RecordRecentlyViewed
        product={{
          id: product._id,
          slug: product.slug,
          name: product.name,
          price: product.price,
          image: product.images[0] ?? "",
        }}
      />

      <div className="container-x pt-28 md:pt-32">
        <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
          <Link href="/" className="hover:text-ink">Home</Link>
          <ChevronRight size={11} className="text-line" />
          <Link href="/shop" className="hover:text-ink">Shop</Link>
          {product.categorySlug ? (
            <>
              <ChevronRight size={11} className="text-line" />
              <Link href={`/categories/${product.categorySlug}`} className="hover:text-ink">
                {product.categoryName}
              </Link>
            </>
          ) : null}
          <ChevronRight size={11} className="text-line" />
          <span className="text-ink-soft">{product.name}</span>
        </nav>

        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <ProductGallery images={product.images} name={product.name} />
          {/* The buy column follows the shopper down a tall gallery instead of scrolling away —
              the single biggest "this shop is professional" cue on a product page. */}
          <div className="lg:sticky lg:top-28 lg:h-fit lg:self-start">
            <BuyBox product={product} isSaved={wishlistIds.includes(product._id)} signedIn={Boolean(session)} />
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-5">
              <ShareProduct
                name={product.name}
                whatsapp={siteSettings.whatsapp?.number || siteSettings.phone || undefined}
              />
              <span className="text-[11px] uppercase tracking-[0.14em] text-muted">SKU {product.sku}</span>
            </div>
          </div>
        </div>

        {/* Description */}
        <div className="mt-16 grid gap-10 border-t border-line pt-12 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <h2 className="font-serif text-2xl">Details</h2>
            <div className="mt-4 space-y-3 whitespace-pre-line text-[13.5px] leading-[1.8] text-ink-soft">
              {product.description}
            </div>
          </div>
          <div>
            <h3 className="text-[11px] font-medium uppercase tracking-[0.18em]">Product information</h3>
            <dl className="mt-4 space-y-2.5 text-[12.5px]">
              <div className="flex justify-between gap-4 border-b border-line/70 pb-2">
                <dt className="text-muted">SKU</dt>
                <dd>{product.sku}</dd>
              </div>
              {product.collections?.length ? (
                <div className="flex justify-between gap-4 border-b border-line/70 pb-2">
                  <dt className="text-muted">Collection</dt>
                  <dd className="text-right">{product.collections.join(", ")}</dd>
                </div>
              ) : null}
              {product.sizes.length ? (
                <div className="flex justify-between gap-4 border-b border-line/70 pb-2">
                  <dt className="text-muted">Sizes</dt>
                  <dd className="text-right">{product.sizes.join(", ")}</dd>
                </div>
              ) : null}
              {product.tags.length ? (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {product.tags.map((tag) => (
                    <Link
                      key={tag}
                      href={`/search?q=${encodeURIComponent(tag)}`}
                      className="border border-line px-2 py-1 text-[10.5px] uppercase tracking-[0.1em] text-muted hover:border-ink hover:text-ink"
                    >
                      {tag}
                    </Link>
                  ))}
                </div>
              ) : null}
            </dl>
          </div>
        </div>

        <ReviewSection
          productId={product._id}
          reviews={reviewItems}
          average={product.ratingAverage ?? 0}
          count={product.ratingCount ?? 0}
          canReview={Boolean(session)}
        />

        <RecentlyViewedRail />

        <section className="py-14">
          <h2 className="mb-8 font-serif text-2xl">You may also like</h2>
          {related.length ? (
            <ProductGrid products={related} />
          ) : (
            <EmptyState title="More pieces coming soon" />
          )}
        </section>
      </div>
    </>
  );
}
