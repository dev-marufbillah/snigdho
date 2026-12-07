import "server-only";
import { connectDB } from "@/lib/db/connect";
import {
  Banner,
  Category,
  Collection,
  HeroSlide,
  HomepageSection,
  NavItem,
  Page,
  Testimonial,
  type IBanner,
  type ICategory,
  type ICollection,
  type IHeroSlide,
  type IHomepageSection,
  type INavItem,
  type IPage,
  type ITestimonial,
} from "@/models";
import { unstable_cache } from "next/cache";
import type {
  HeroSlideData,
  NavCategoryNode,
  NavDropdownCategory,
  NavDropdownCollection,
  NavLink,
} from "@/types";

/**
 * Shell data (navigation, mega-menu, hero, homepage sections, collections,
 * testimonials, CMS pages) is read on every single page render. It changes only
 * when an admin edits content, so it is cached for a minute and revalidated in
 * the background — a click on a new page no longer waits on five Mongo queries.
 */
const SHELL_TTL = 60;

async function getNavItems_uncached(): Promise<NavLink[]> {
  try {
    await connectDB();
    const items = await NavItem.find({ isVisible: true })
      .sort({ order: 1 })
      .lean<INavItem[]>();
    return items.map((i) => ({
      label: i.label,
      url: i.url,
      layout: i.layout ?? "auto",
      children: i.children?.length ? i.children.map((c) => ({ label: c.label, url: c.url })) : [],
    }));
  } catch {
    return [];
  }
}

async function getHeroSlides_uncached(): Promise<HeroSlideData[]> {
  try {
    await connectDB();
    const slides = await HeroSlide.find({ isActive: true }).sort({ order: 1 }).lean<IHeroSlide[]>();
    return slides.map((s) => ({
      _id: String(s._id),
      eyebrow: s.eyebrow,
      heading: s.heading,
      description: s.description,
      buttonText: s.buttonText,
      buttonUrl: s.buttonUrl,
      desktopImage: s.desktopImage,
      mobileImage: s.mobileImage,
      align: s.align,
    }));
  } catch {
    return [];
  }
}

async function getHomepageSections_uncached(): Promise<IHomepageSection[]> {
  try {
    await connectDB();
    return await HomepageSection.find({ isActive: true }).sort({ order: 1 }).lean<IHomepageSection[]>();
  } catch {
    return [];
  }
}

async function getCategories_uncached(onlyActive = true): Promise<ICategory[]> {
  try {
    await connectDB();
    const query = onlyActive ? { isActive: true } : {};
    return await Category.find(query).sort({ order: 1, name: 1 }).lean<ICategory[]>();
  } catch {
    return [];
  }
}

async function getCollections_uncached(onlyActive = true): Promise<ICollection[]> {
  try {
    await connectDB();
    const query = onlyActive ? { isActive: true } : {};
    return await Collection.find(query).sort({ order: 1, name: 1 }).lean<ICollection[]>();
  } catch {
    return [];
  }
}

async function getBanners_uncached(placement?: IBanner["placement"]): Promise<IBanner[]> {
  try {
    await connectDB();
    const query = placement ? { isActive: true, placement } : { isActive: true };
    return await Banner.find(query).sort({ order: 1 }).lean<IBanner[]>();
  } catch {
    return [];
  }
}

async function getTestimonials_uncached(): Promise<ITestimonial[]> {
  try {
    await connectDB();
    return await Testimonial.find({ isActive: true }).sort({ order: 1 }).lean<ITestimonial[]>();
  } catch {
    return [];
  }
}

export async function getPageBySlug(slug: string): Promise<IPage | null> {
  try {
    await connectDB();
    return await Page.findOne({ slug: slug.toLowerCase(), isPublished: true }).lean<IPage>();
  } catch {
    return null;
  }
}

export async function getPublishedPages(): Promise<IPage[]> {
  try {
    await connectDB();
    return await Page.find({ isPublished: true }).sort({ title: 1 }).lean<IPage[]>();
  } catch {
    return [];
  }
}

/**
 * Data behind the header mega menus and the search palette: live categories with
 * their photos and a real product count, plus the curated collections.
 * Kept in one place so the header, the palette and the category page agree.
 */
async function getMenuData_uncached(): Promise<{
  categories: NavDropdownCategory[];
  collections: NavDropdownCollection[];
}> {
  try {
    await connectDB();
    const { Product } = await import("@/models");
    const [categories, collections, counts] = await Promise.all([
      Category.find({ isActive: true }).sort({ order: 1, name: 1 }).lean<ICategory[]>(),
      Collection.find({ isActive: true }).sort({ order: 1, name: 1 }).lean<ICollection[]>(),
      // Products use `status`, not `isActive` — matching the wrong field made every
      // menu tile read "0 pieces".
      Product.aggregate<{ _id: unknown; count: number }>([
        { $match: { status: "published" } },
        { $group: { _id: "$category", count: { $sum: 1 } } },
      ]),
    ]);

    const byCategory: Record<string, number> = {};
    for (const row of counts) byCategory[String(row._id)] = row.count;

    /**
     * The whole category tree, to any depth. The mega menu used to stop at one level,
     * which silently hid everything below a subcategory; each level is now built
     * recursively and a parent's count includes everything underneath it.
     */
    const childrenOf = (parentId?: string): (NavCategoryNode & { productCount: number })[] =>
      categories
        .filter((category) => String(category.parent ?? "") === (parentId ?? ""))
        .map((category) => {
          const kids = childrenOf(String(category._id));
            const own = byCategory[String(category._id)] ?? 0;
          return {
            _id: String(category._id),
            name: category.name,
            slug: category.slug,
            section: category.section,
            productCount: own + kids.reduce((sum, kid) => sum + kid.productCount, 0),
            children: kids,
          };
        });

    return {
      categories: childrenOf(undefined).map((node) => ({
        ...node,
        image: categories.find((category) => String(category._id) === node._id)?.image,
        description: categories.find((category) => String(category._id) === node._id)?.description,
      })),
      collections: collections.map((collection) => ({
        _id: String(collection._id),
        name: collection.name,
        slug: collection.slug,
        banner: collection.banner,
        description: collection.description,
      })),
    };
  } catch {
    return { categories: [], collections: [] };
  }
}

/** Cached readers — one Mongo round trip per minute per key, shared by every page. */
/**
 * Every reader below carries a tag that its admin screen invalidates on save, so switching
 * something off in admin removes it from the storefront immediately instead of waiting for the
 * one-minute window. `getMenuData` (header mega menu + search palette) is cached too, otherwise
 * a hidden category or collection kept showing in the dropdown for a minute.
 */
export const getMenuData = unstable_cache(getMenuData_uncached, ["menu-data"], {
  revalidate: SHELL_TTL,
  tags: ["content:menu"],
});

export const getNavItems = unstable_cache(getNavItems_uncached, ["nav-items"], {
  revalidate: SHELL_TTL,
  tags: ["content:nav"],
});
export const getHeroSlides = unstable_cache(getHeroSlides_uncached, ["hero-slides"], {
  revalidate: SHELL_TTL,
  tags: ["content:hero"],
});
export const getHomepageSections = unstable_cache(getHomepageSections_uncached, ["homepage-sections"], {
  revalidate: SHELL_TTL,
  tags: ["content:sections"],
});
export const getTestimonials = unstable_cache(getTestimonials_uncached, ["testimonials"], {
  revalidate: SHELL_TTL,
  tags: ["content:testimonials"],
});
export const getCategories = unstable_cache(
  async (onlyActive = true) => getCategories_uncached(onlyActive),
  ["categories"],
  { revalidate: SHELL_TTL, tags: ["content:categories"] },
);

export const getBanners = unstable_cache(
  async (placement?: IBanner["placement"]) => getBanners_uncached(placement),
  ["banners"],
  { revalidate: SHELL_TTL, tags: ["content:sections"] },
);
export const getCollections = unstable_cache(
  async (onlyActive = true) => getCollections_uncached(onlyActive),
  ["collections"],
  { revalidate: SHELL_TTL, tags: ["content:collections", "content:menu"] },
);
