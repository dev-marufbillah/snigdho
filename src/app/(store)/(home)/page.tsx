import type { Metadata } from "next";
import { Hero } from "@/components/homepage/Hero";
import { HomeSection } from "@/components/homepage/Sections";
import { getHeroSlides, getHomepageSections, getBanners, getCategories, getCollections, getTestimonials } from "@/services/content";
import { listProducts, getProductsByIds, getSaleProducts } from "@/services/products";
import { getCachedSiteSettings } from "@/services/settings";
import { getNavItems, getMenuData } from "@/services/content";
import { HeaderWithSearch } from "@/components/navigation/HeaderData";
import type { NavLink } from "@/types";
import type { CategoryCardData, CollectionCardData } from "@/types";

/**
 * Cached, like the rest of the public shell. The page used to read the customer
 * session only to colour the header, which cost ~0.9 s of TTFB on the most-visited
 * route. The header now personalises itself client-side via <SessionSync />.
 */
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getCachedSiteSettings();
  return {
    title: settings.seo.metaTitle,
    description: settings.seo.metaDescription,
    keywords: settings.seo.keywords,
    alternates: { canonical: "/" },
    openGraph: {
      title: settings.seo.metaTitle,
      description: settings.seo.metaDescription,
      images: settings.seo.ogImage ? [settings.seo.ogImage] : undefined,
    },
  };
}

/** Section fallbacks used before the admin customises the homepage. */
const DEFAULT_SECTIONS = [
  { type: "featured_categories", title: "Shop by Category", subtitle: "Browse", limit: 6, order: 1 },
  { type: "new_arrivals", title: "New Arrivals", subtitle: "Just In", limit: 8, order: 2 },
  { type: "banner", title: "Banner", subtitle: "", limit: 1, order: 3 },
  { type: "best_sellers", title: "Best Sellers", subtitle: "Most Loved", limit: 8, order: 4 },
  { type: "featured_collections", title: "Featured Collections", subtitle: "Curated", limit: 4, order: 5 },
  { type: "special_offers", title: "Special Offers", subtitle: "Limited Time", limit: 4, order: 6 },
  { type: "testimonials", title: "Loved by our customers", subtitle: "Kind Words", limit: 3, order: 7 },
  { type: "newsletter", title: "Join the Snigdho Circle", subtitle: "", limit: 1, order: 8 },
] as const;

export default async function HomePage() {
  const [nav, menu] = await Promise.all([getNavItems(), getMenuData()]);

  const navLinks: NavLink[] = nav.length
    ? nav
    : [
        { label: "Home", url: "/" },
        { label: "Women's Fashion", url: "/women" },
        { label: "Men's Fashion", url: "/men" },
        { label: "Shop", url: "/shop" },
        { label: "Collections", url: "/collections" },
        { label: "About", url: "/about" },
        { label: "Contact", url: "/contact" },
      ];

  const [slides, cmsSections, banners, categories, collections, testimonials] = await Promise.all([
    getHeroSlides(),
    getHomepageSections(),
    getBanners("homepage_mid"),
    getCategories(),
    getCollections(),
    getTestimonials(),
  ]);

  const sections = (cmsSections.length ? cmsSections : (DEFAULT_SECTIONS as unknown as typeof cmsSections));

  // Resolve product collections once per section type that needs them.
  const needsNew = sections.some((s) => s.type === "new_arrivals");
  const needsBest = sections.some((s) => s.type === "best_sellers");
  const needsOffers = sections.some((s) => s.type === "special_offers");

  const [newArrivals, bestSellers, offers] = await Promise.all([
    needsNew ? listProducts({ sort: "latest", limit: 8 }) : null,
    needsBest ? listProducts({ sort: "best_selling", limit: 8 }) : null,
    needsOffers ? getSaleProducts(4) : null,
  ]);

  // Manual selections stored on a section override the automatic list.
  const manualIds = sections.flatMap((s) => (s.products ?? []).map(String));
  const manual = manualIds.length ? await getProductsByIds([...new Set(manualIds)], 24) : [];

  const categoryCards: CategoryCardData[] = categories.map((c) => ({
    _id: String(c._id),
    name: c.name,
    slug: c.slug,
    image: c.image,
    description: c.description,
  }));

  const collectionCards: CollectionCardData[] = collections.map((c) => ({
    _id: String(c._id),
    name: c.name,
    slug: c.slug,
    banner: c.banner,
    description: c.description,
  }));

  const sectionData = {
    newArrivals: newArrivals?.products.length ? newArrivals.products : manual,
    bestSellers: bestSellers?.products.length ? bestSellers.products : manual,
    specialOffers: offers ?? [],
    categories: categoryCards,
    collections: collectionCards,
    banners: banners.map((b) => ({
      _id: String(b._id),
      title: b.title,
      subtitle: b.subtitle,
      description: b.description,
      image: b.image,
      ctaLabel: b.ctaLabel,
      ctaUrl: b.ctaUrl,
      placement: b.placement,
    })),
    testimonials: testimonials.map((t) => ({
      _id: String(t._id),
      name: t.name,
      location: t.location,
      quote: t.quote,
      rating: t.rating,
    })),
  };

  return (
    <>
      {/* Home renders its own header so it can stay transparent over the hero
          instead of stacking a solid bar on top of it.
          The wrapper is `absolute` (not `fixed`) so the bar is positioned by the
          page, not the viewport, and cannot end up stacked twice by a cached shell. */}
      <div data-home-header className="absolute inset-x-0 top-0 z-50">
        <HeaderWithSearch
          nav={navLinks}
          transparent
          categories={menu.categories}
          collections={menu.collections}
        />
      </div>
      <Hero slides={slides} />
      {sections.map((section) => (
        <HomeSection key={String(section._id ?? section.type)} section={section} data={sectionData} />
      ))}
    </>
  );
}
