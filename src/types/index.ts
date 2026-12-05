/* Shared client-safe types (no Mongoose imports). */

export interface NavLink {
  label: string;
  url: string;
  children?: { label: string; url: string }[];
  /** Chosen in Admin → Navigation. "auto" lets the menu pick by content. */
  layout?: "auto" | "mega" | "list" | "plain";
}

/** One level of the category tree (parent → sub → sub-sub …). */
export interface NavCategoryNode {
  _id: string;
  name: string;
  slug: string;
  productCount?: number;
  section?: "men" | "women" | "both";
  children?: NavCategoryNode[];
}

/** A category rendered inside the Shop mega menu (with its photo). */
export interface NavDropdownCategory {
  _id: string;
  name: string;
  slug: string;
  image?: string;
  description?: string;
  productCount: number;
  /**
   * Subcategories, rendered under the parent in the mega menu. Nested to any depth:
   * `children` of a child are its own subcategories, and so on.
   */
  children?: NavCategoryNode[];
  /** men / women / both — used to keep each shop's menu to its own categories. */
  section?: "men" | "women" | "both";
}

/** A collection rendered inside the Collections mega menu. */
export interface NavDropdownCollection {
  _id: string;
  name: string;
  slug: string;
  banner?: string;
  description?: string;
}

export interface ProductCardData {
  _id: string;
  name: string;
  slug: string;
  price: number;
  compareAtPrice?: number | null;
  images: string[];
  colors: { name: string; hex: string }[];
  sizes: string[];
  isNewArrival?: boolean;
  isBestSeller?: boolean;
  stock: number;
  ratingAverage: number;
  ratingCount: number;
  categoryName?: string;
}

export interface ProductDetailData extends ProductCardData {
  sku: string;
  description: string;
  shortDescription?: string;
  tags: string[];
  variants: { _id?: string; sku: string; size: string; color: string; colorHex?: string; stock: number; price?: number }[];
  categorySlug?: string;
  categoryName?: string;
  collections?: string[];
  returnPolicy?: string;
  metaTitle?: string;
  metaDescription?: string;
}

export interface HeroSlideData {
  _id: string;
  eyebrow: string;
  heading: string;
  description?: string;
  buttonText: string;
  buttonUrl: string;
  desktopImage: string;
  mobileImage?: string;
  align: "left" | "right";
}

export interface CategoryCardData {
  _id: string;
  name: string;
  slug: string;
  image?: string;
  description?: string;
  productCount?: number;
}

export interface CollectionCardData {
  _id: string;
  name: string;
  slug: string;
  banner?: string;
  description?: string;
}

export interface BannerData {
  _id: string;
  title: string;
  subtitle?: string;
  description?: string;
  image: string;
  ctaLabel?: string;
  ctaUrl?: string;
}

export interface BannerPlacement extends BannerData {
  placement: "homepage_mid" | "homepage_strip";
}

export interface FooterData {
  description: string;
  columns: { title: string; links: { label: string; url: string }[] }[];
  socials: { platform: string; url: string }[];
  contact: { phone: string; email: string; address: string };
  copyright: string;
  paymentNote: string;
  showNewsletter: boolean;
}

export interface ApiResponse<T> {
  ok: boolean;
  data?: T;
  error?: string;
  fieldErrors?: Record<string, string>;
}

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "returned";
