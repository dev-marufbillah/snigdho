import mongoose, { Schema, type Model, type Types } from "mongoose";

/** Reference to another document. Populated at query time when needed. */
type Ref = Types.ObjectId;

const opts = { timestamps: true, versionKey: false } as const;

/* ────────────────────────────── Users ────────────────────────────── */
export type AdminRole = "super_admin" | "admin" | "manager" | "editor" | "order_manager";

export interface IUser {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  passwordHash: string;
  /** "customer" for shoppers, otherwise an admin role. */
  role: AdminRole | "customer";
  isActive: boolean;
  emailVerified: boolean;
  wishlist: Ref[];
  lastLoginAt?: Date;
  /**
   * Bumped on sign-out, password change/reset and admin deactivation. Every server-side session
   * check compares this against the `ver` claim in the cookie, so a signed-out or deactivated
   * session stops working immediately instead of living on for up to 30 days.
   */
  tokenVersion: number;
  resetTokenHash?: string;
  resetTokenExpiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    phone: { type: String, trim: true, maxlength: 32 },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ["customer", "super_admin", "admin", "manager", "editor", "order_manager"],
      default: "customer",
      index: true,
    },
    isActive: { type: Boolean, default: true },
    emailVerified: { type: Boolean, default: false },
    wishlist: [{ type: Schema.Types.ObjectId, ref: "Product" }],
    lastLoginAt: Date,
    tokenVersion: { type: Number, default: 0, select: false },
    resetTokenHash: { type: String, select: false },
    resetTokenExpiresAt: { type: Date, select: false },
  },
  opts,
);
userSchema.index({ role: 1, createdAt: -1 });

export const User: Model<IUser> =
  (mongoose.models.User as Model<IUser>) ?? mongoose.model<IUser>("User", userSchema);

/* ────────────────────────────── Addresses ────────────────────────────── */
export interface IAddress {
  _id: string;
  user: Ref;
  label: string;
  fullName: string;
  phone: string;
  district: string;
  city: string;
  area?: string;
  address: string;
  isDefault: boolean;
}

const addressSchema = new Schema<IAddress>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    label: { type: String, default: "Home", trim: true },
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    district: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    area: { type: String, trim: true },
    address: { type: String, required: true, trim: true },
    isDefault: { type: Boolean, default: false },
  },
  opts,
);

export const Address: Model<IAddress> =
  (mongoose.models.Address as Model<IAddress>) ?? mongoose.model<IAddress>("Address", addressSchema);

/* ────────────────────────────── Categories ────────────────────────────── */
/** Which storefront the record belongs to. "both" is shown in each shop. */
export type ShopSection = "men" | "women" | "both";

export interface ICategory {
  _id: string;
  name: string;
  slug: string;
  /** Men's Fashion / Women's Fashion / both. Subcategories inherit the parent. */
  section: ShopSection;
  description?: string;
  image?: string;
  parent?: Ref | null;
  order: number;
  isActive: boolean;
  showInNav: boolean;
  metaTitle?: string;
  metaDescription?: string;
  createdAt: Date;
  updatedAt: Date;
}

const categorySchema = new Schema<ICategory>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, index: true, lowercase: true, trim: true },
    section: { type: String, enum: ["men", "women", "both"], default: "both", index: true },
    description: { type: String, trim: true, maxlength: 2000 },
    image: { type: String, trim: true },
    parent: { type: Schema.Types.ObjectId, ref: "Category", default: null, index: true },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true, index: true },
    showInNav: { type: Boolean, default: true },
    metaTitle: { type: String, trim: true },
    metaDescription: { type: String, trim: true, maxlength: 320 },
  },
  opts,
);
categorySchema.index({ order: 1, name: 1 });

export const Category: Model<ICategory> =
  (mongoose.models.Category as Model<ICategory>) ??
  mongoose.model<ICategory>("Category", categorySchema);

/* ────────────────────────────── Collections ────────────────────────────── */
export interface ICollection {
  _id: string;
  name: string;
  slug: string;
  /** Men's Fashion / Women's Fashion / both — which shop the edit belongs to. */
  section: ShopSection;
  description?: string;
  banner?: string;
  order: number;
  isActive: boolean;
  featured: boolean;
  metaTitle?: string;
  metaDescription?: string;
}

const collectionSchema = new Schema<ICollection>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, index: true, lowercase: true, trim: true },
    section: { type: String, enum: ["men", "women", "both"], default: "both", index: true },
    description: { type: String, trim: true, maxlength: 2000 },
    banner: { type: String, trim: true },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true, index: true },
    featured: { type: Boolean, default: false },
    metaTitle: { type: String, trim: true },
    metaDescription: { type: String, trim: true, maxlength: 320 },
  },
  opts,
);

export const Collection: Model<ICollection> =
  (mongoose.models.Collection as Model<ICollection>) ??
  mongoose.model<ICollection>("Collection", collectionSchema);

/* ────────────────────────────── Products ────────────────────────────── */
export interface IVariant {
  _id?: string;
  sku: string;
  size: string;
  color: string;
  colorHex?: string;
  stock: number;
  price?: number;
  compareAtPrice?: number;
}

export interface IProduct {
  _id: string;
  name: string;
  slug: string;
  sku: string;
  /** Men's Fashion / Women's Fashion / both. */
  section: ShopSection;
  shortDescription?: string;
  description: string;
  price: number;
  compareAtPrice?: number;
  costPrice?: number;
  images: string[];
  category: Ref;
  subcategory?: Ref | null;
  categories?: Ref[];
  subcategories?: Ref[];
  collections: Ref[];
  tags: string[];
  sizes: string[];
  colors: { name: string; hex: string }[];
  variants: IVariant[];
  stock: number;
  lowStockThreshold: number;
  weight?: number;
  status: "draft" | "published";
  isFeatured: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  soldCount: number;
  ratingAverage: number;
  ratingCount: number;
  returnPolicy?: string;
  metaTitle?: string;
  metaDescription?: string;
  createdAt: Date;
  updatedAt: Date;
}

const variantSchema = new Schema<IVariant>(
  {
    sku: { type: String, required: true, trim: true },
    size: { type: String, required: true, trim: true },
    color: { type: String, required: true, trim: true },
    colorHex: { type: String, trim: true, default: "#000000" },
    stock: { type: Number, required: true, min: 0, default: 0 },
    price: { type: Number, min: 0 },
    compareAtPrice: { type: Number, min: 0 },
  },
  { _id: true, versionKey: false },
);

const productSchema = new Schema<IProduct>(
  {
    name: { type: String, required: true, trim: true, maxlength: 200 },
    slug: { type: String, required: true, unique: true, index: true, lowercase: true, trim: true },
    sku: { type: String, required: true, unique: true, uppercase: true, trim: true, index: true },
    section: { type: String, enum: ["men", "women", "both"], default: "both", index: true },
    shortDescription: { type: String, trim: true, maxlength: 400 },
    description: { type: String, required: true, trim: true, maxlength: 20000 },
    price: { type: Number, required: true, min: 0 },
    compareAtPrice: { type: Number, min: 0 },
    costPrice: { type: Number, min: 0 },
    images: { type: [String], default: [] },
    category: { type: Schema.Types.ObjectId, ref: "Category", required: true, index: true },
    subcategory: { type: Schema.Types.ObjectId, ref: "Category", default: null },
    // A piece can sit in more than one category; `category` above stays the primary.
    categories: [{ type: Schema.Types.ObjectId, ref: "Category", index: true }],
    subcategories: [{ type: Schema.Types.ObjectId, ref: "Category" }],
    collections: [{ type: Schema.Types.ObjectId, ref: "Collection", index: true }],
    tags: { type: [String], default: [], index: true },
    sizes: { type: [String], default: [] },
    colors: {
      type: [{ _id: false, name: String, hex: String }],
      default: [],
    },
    variants: { type: [variantSchema], default: [] },
    stock: { type: Number, default: 0, min: 0, index: true },
    lowStockThreshold: { type: Number, default: 5 },
    weight: { type: Number, min: 0 },
    status: { type: String, enum: ["draft", "published"], default: "draft", index: true },
    isFeatured: { type: Boolean, default: false, index: true },
    isNewArrival: { type: Boolean, default: false, index: true },
    isBestSeller: { type: Boolean, default: false, index: true },
    soldCount: { type: Number, default: 0 },
    ratingAverage: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0 },
    returnPolicy: { type: String, trim: true, maxlength: 1000 },
    metaTitle: { type: String, trim: true, maxlength: 200 },
    metaDescription: { type: String, trim: true, maxlength: 320 },
  },
  opts,
);
productSchema.index({ name: "text", sku: "text", tags: "text", shortDescription: "text" });
productSchema.index({ status: 1, createdAt: -1 });
productSchema.index({ status: 1, price: 1 });
productSchema.index({ category: 1, status: 1 });
productSchema.index({ soldCount: -1 });

export const Product: Model<IProduct> =
  (mongoose.models.Product as Model<IProduct>) ?? mongoose.model<IProduct>("Product", productSchema);

/* ────────────────────────────── Orders ────────────────────────────── */
export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "returned";

export const ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
];

export interface IOrderItem {
  product: Ref;
  name: string;
  slug: string;
  sku: string;
  image?: string;
  size: string;
  color: string;
  price: number;
  quantity: number;
  lineTotal: number;
}

export interface IStatusEvent {
  status: OrderStatus;
  note?: string;
  at: Date;
}

export interface IOrder {
  _id: string;
  orderNumber: string;
  user?: Ref | null;
  customer: {
    name: string;
    phone: string;
    email?: string;
  };
  shippingAddress: {
    district: string;
    city: string;
    area?: string;
    address: string;
    note?: string;
  };
  items: IOrderItem[];
  subtotal: number;
  discount: number;
  shippingCharge: number;
  total: number;
  couponCode?: string;
  paymentMethod: "cod" | "bkash" | "nagad" | "bank" | "card";
  /** Transaction id / reference the shopper typed for a manual payment. */
  paymentRef?: string;
  /**
   * Courier hand-over. The admin picks the partner from Admin → Couriers (or types one ad hoc) and
   * gets a tracking code; the shopper is told about it in the account, not by email yet.
   */
  courier?: {
    /** The Courier document, when the partner is one of the saved ones. */
    partner?: string;
    name?: string;
    trackingCode?: string;
    trackingUrl?: string;
    /** When the parcel was handed over. */
    handedAt?: Date;
  };
  paymentStatus: "unpaid" | "paid" | "refunded";
  /** Gateway transaction reference / failure reason, shown in the admin. */
  paymentNote?: string;
  status: OrderStatus;
  statusHistory: IStatusEvent[];
  adminNotes?: string;
  trackingCode: string;
  stockRestored: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const orderItemSchema = new Schema<IOrderItem>(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    name: { type: String, required: true },
    slug: { type: String, required: true },
    sku: { type: String, required: true },
    image: String,
    size: { type: String, default: "" },
    color: { type: String, default: "" },
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false, versionKey: false },
);

const orderSchema = new Schema<IOrder>(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true },
    customer: {
      name: { type: String, required: true, trim: true },
      phone: { type: String, required: true, trim: true },
      email: { type: String, trim: true, lowercase: true },
    },
    shippingAddress: {
      district: { type: String, required: true },
      city: { type: String, required: true },
      area: String,
      address: { type: String, required: true },
      note: String,
    },
    items: { type: [orderItemSchema], required: true, validate: (v: IOrderItem[]) => v.length > 0 },
    subtotal: { type: Number, required: true, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    shippingCharge: { type: Number, default: 0, min: 0 },
    total: { type: Number, required: true, min: 0 },
    couponCode: { type: String, uppercase: true, trim: true },
    paymentMethod: { type: String, enum: ["cod", "bkash", "nagad", "bank", "card"], default: "cod" },
    paymentRef: { type: String, trim: true, maxlength: 120 },
    courier: {
      partner: { type: Schema.Types.ObjectId, ref: "Courier", default: null },
      name: { type: String, trim: true, maxlength: 120 },
      trackingCode: { type: String, trim: true, maxlength: 80 },
      trackingUrl: { type: String, trim: true, maxlength: 400 },
      handedAt: { type: Date },
    },
    paymentStatus: { type: String, enum: ["unpaid", "paid", "refunded"], default: "unpaid" },
    paymentNote: { type: String, maxlength: 500 },
    status: { type: String, enum: ORDER_STATUSES, default: "pending", index: true },
    statusHistory: {
      type: [{ _id: false, status: String, note: String, at: { type: Date, default: Date.now } }],
      default: [],
    },
    adminNotes: { type: String, maxlength: 4000 },
    trackingCode: { type: String, required: true, index: true },
    stockRestored: { type: Boolean, default: false },
  },
  opts,
);
orderSchema.index({ createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ "customer.phone": 1 });

export const Order: Model<IOrder> =
  (mongoose.models.Order as Model<IOrder>) ?? mongoose.model<IOrder>("Order", orderSchema);

/* ────────────────────────────── Coupons ────────────────────────────── */
export interface ICoupon {
  _id: string;
  code: string;
  description?: string;
  type: "percentage" | "fixed";
  value: number;
  minOrderAmount: number;
  maxDiscount?: number;
  startsAt?: Date;
  expiresAt?: Date;
  usageLimit?: number;
  usedCount: number;
  perCustomerLimit: number;
  appliesTo: "all" | "categories" | "products";
  categories: Ref[];
  products: Ref[];
  isActive: boolean;
}

const couponSchema = new Schema<ICoupon>(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, index: true },
    description: { type: String, trim: true, maxlength: 300 },
    type: { type: String, enum: ["percentage", "fixed"], required: true },
    value: { type: Number, required: true, min: 0 },
    minOrderAmount: { type: Number, default: 0, min: 0 },
    maxDiscount: { type: Number, min: 0 },
    startsAt: Date,
    expiresAt: Date,
    usageLimit: { type: Number, min: 0 },
    usedCount: { type: Number, default: 0, min: 0 },
    perCustomerLimit: { type: Number, default: 1, min: 1 },
    appliesTo: { type: String, enum: ["all", "categories", "products"], default: "all" },
    categories: [{ type: Schema.Types.ObjectId, ref: "Category" }],
    products: [{ type: Schema.Types.ObjectId, ref: "Product" }],
    isActive: { type: Boolean, default: true, index: true },
  },
  opts,
);

export const Coupon: Model<ICoupon> =
  (mongoose.models.Coupon as Model<ICoupon>) ?? mongoose.model<ICoupon>("Coupon", couponSchema);

/* ────────────────────────────── Reviews ────────────────────────────── */
export interface IReview {
  _id: string;
  product: Ref;
  user?: Ref | null;
  name: string;
  rating: number;
  title?: string;
  comment: string;
  isApproved: boolean;
  createdAt: Date;
}

const reviewSchema = new Schema<IReview>(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: "User", default: null },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, trim: true, maxlength: 160 },
    comment: { type: String, required: true, trim: true, maxlength: 2000 },
    isApproved: { type: Boolean, default: false, index: true },
  },
  opts,
);
reviewSchema.index({ product: 1, createdAt: -1 });

export const Review: Model<IReview> =
  (mongoose.models.Review as Model<IReview>) ?? mongoose.model<IReview>("Review", reviewSchema);

/* ────────────────────────────── Cart ────────────────────────────── */
export interface ICartItem {
  product: Ref;
  variantId?: string;
  size: string;
  color: string;
  quantity: number;
}

export interface ICart {
  _id: string;
  user?: Ref | null;
  guestToken?: string | null;
  items: ICartItem[];
  updatedAt: Date;
}

const cartSchema = new Schema<ICart>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true },
    guestToken: { type: String, default: null, index: true },
    items: {
      type: [
        {
          _id: false,
          product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
          variantId: String,
          size: { type: String, default: "" },
          color: { type: String, default: "" },
          quantity: { type: Number, required: true, min: 1, max: 99 },
        },
      ],
      default: [],
    },
  },
  { timestamps: true, versionKey: false },
);

export const Cart: Model<ICart> =
  (mongoose.models.Cart as Model<ICart>) ?? mongoose.model<ICart>("Cart", cartSchema);

/* ────────────────────────────── Hero slides ────────────────────────────── */
export interface IHeroSlide {
  _id: string;
  eyebrow: string;
  heading: string;
  description?: string;
  buttonText: string;
  buttonUrl: string;
  desktopImage: string;
  mobileImage?: string;
  align: "left" | "right";
  order: number;
  isActive: boolean;
}

const heroSlideSchema = new Schema<IHeroSlide>(
  {
    eyebrow: { type: String, default: "" },
    heading: { type: String, required: true },
    description: { type: String, maxlength: 600 },
    buttonText: { type: String, default: "Shop Collection" },
    buttonUrl: { type: String, default: "/shop" },
    desktopImage: { type: String, required: true },
    mobileImage: { type: String },
    align: { type: String, enum: ["left", "right"], default: "right" },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true, index: true },
  },
  opts,
);

export const HeroSlide: Model<IHeroSlide> =
  (mongoose.models.HeroSlide as Model<IHeroSlide>) ??
  mongoose.model<IHeroSlide>("HeroSlide", heroSlideSchema);

/* ────────────────────────────── Courier partners ────────────────────────────── */
/**
 * A courier the shop delivers with — Steadfast, Pathao, Sundarban, RedX, or the owner's own.
 *
 * Nothing here is hard-coded: the owner adds a partner once (name, phone, per-delivery charge,
 * tracking-link pattern) and then picks it per order. `codCharge` is what the courier keeps on a
 * cash-on-delivery parcel, so the courier bill of an order can be worked out exactly.
 */
export interface ICourier {
  _id: string;
  name: string;
  logo?: string;
  /** Where to send the parcel / who to call, shown on the admin order screen. */
  phone?: string;
  website?: string;
  /** Optional tracking URL with a `{code}` placeholder, e.g. https://steadfast.com.bd/t/{code} */
  trackingUrlPattern?: string;
  /** Delivery charge the courier bills (৳). */
  deliveryCharge: number;
  /** Extra the courier keeps on a COD parcel (৳ or % — free text, the amount is the truth). */
  codCharge: number;
  /** City / zone this partner covers — free text so the owner can note anything. */
  coverage?: string;
  notes?: string;
  isActive: boolean;
  order: number;
}

const courierSchema = new Schema<ICourier>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    logo: { type: String, default: "", trim: true },
    phone: { type: String, default: "", trim: true, maxlength: 40 },
    website: { type: String, default: "", trim: true, maxlength: 200 },
    trackingUrlPattern: { type: String, default: "", trim: true, maxlength: 300 },
    deliveryCharge: { type: Number, default: 0, min: 0 },
    codCharge: { type: Number, default: 0, min: 0 },
    coverage: { type: String, default: "", trim: true, maxlength: 200 },
    notes: { type: String, default: "", trim: true, maxlength: 1000 },
    isActive: { type: Boolean, default: true, index: true },
    order: { type: Number, default: 0 },
  },
  opts,
);

export const Courier: Model<ICourier> =
  (mongoose.models.Courier as Model<ICourier>) ?? mongoose.model<ICourier>("Courier", courierSchema);

/* ────────────────────────────── Banners ────────────────────────────── */
export interface IBanner {
  _id: string;
  title: string;
  subtitle?: string;
  description?: string;
  image: string;
  ctaLabel?: string;
  ctaUrl?: string;
  placement: "homepage_mid" | "homepage_strip";
  order: number;
  isActive: boolean;
}

const bannerSchema = new Schema<IBanner>(
  {
    title: { type: String, required: true },
    subtitle: { type: String },
    description: { type: String, maxlength: 600 },
    image: { type: String, required: true },
    ctaLabel: { type: String },
    ctaUrl: { type: String },
    placement: { type: String, enum: ["homepage_mid", "homepage_strip"], default: "homepage_mid" },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true, index: true },
  },
  opts,
);

export const Banner: Model<IBanner> =
  (mongoose.models.Banner as Model<IBanner>) ?? mongoose.model<IBanner>("Banner", bannerSchema);

/* ────────────────────────────── Homepage sections ────────────────────────────── */
export type HomepageSectionType =
  | "featured_categories"
  | "new_arrivals"
  | "banner"
  | "best_sellers"
  | "featured_collections"
  | "special_offers"
  | "testimonials"
  | "newsletter";

export interface IHomepageSection {
  _id: string;
  type: HomepageSectionType;
  title?: string;
  subtitle?: string;
  limit: number;
  order: number;
  isActive: boolean;
  /** Manual product selection; empty means "automatic" (query based). */
  products: Ref[];
  categories: Ref[];
  collections: Ref[];
}

const homepageSectionSchema = new Schema<IHomepageSection>(
  {
    type: {
      type: String,
      enum: [
        "featured_categories",
        "new_arrivals",
        "banner",
        "best_sellers",
        "featured_collections",
        "special_offers",
        "testimonials",
        "newsletter",
      ],
      required: true,
    },
    title: { type: String },
    subtitle: { type: String, maxlength: 400 },
    limit: { type: Number, default: 8, min: 1, max: 24 },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    products: [{ type: Schema.Types.ObjectId, ref: "Product" }],
    categories: [{ type: Schema.Types.ObjectId, ref: "Category" }],
    collections: [{ type: Schema.Types.ObjectId, ref: "Collection" }],
  },
  opts,
);
homepageSectionSchema.index({ order: 1 });

export const HomepageSection: Model<IHomepageSection> =
  (mongoose.models.HomepageSection as Model<IHomepageSection>) ??
  mongoose.model<IHomepageSection>("HomepageSection", homepageSectionSchema);

/* ────────────────────────────── Navigation ────────────────────────────── */
/** How a header dropdown is drawn. */
export type NavLayout = "auto" | "mega" | "list" | "plain";

export interface INavItem {
  label: string;
  url: string;
  layout: NavLayout;
  children: { label: string; url: string }[];
  order: number;
  isVisible: boolean;
}

const navItemSchema = new Schema<INavItem>(
  {
    label: { type: String, required: true },
    url: { type: String, required: true },
    layout: { type: String, enum: ["auto", "mega", "list", "plain"], default: "auto" },
    children: { type: [{ _id: false, label: String, url: String }], default: [] },
    order: { type: Number, default: 0 },
    isVisible: { type: Boolean, default: true },
  },
  { timestamps: true, versionKey: false },
);

export const NavItem: Model<INavItem> =
  (mongoose.models.NavItem as Model<INavItem>) ?? mongoose.model<INavItem>("NavItem", navItemSchema);

/* ────────────────────────────── Footer / settings ────────────────────────────── */
export interface IFooterColumn {
  title: string;
  links: { label: string; url: string }[];
}

export interface IFooter {
  _id: string;
  key: "footer";
  description: string;
  columns: IFooterColumn[];
  socials: { platform: string; url: string }[];
  contact: { phone: string; email: string; address: string };
  copyright: string;
  paymentNote: string;
  showNewsletter: boolean;
}

const footerSchema = new Schema<IFooter>(
  {
    key: { type: String, default: "footer", unique: true },
    description: { type: String, default: "" },
    columns: {
      type: [{ _id: false, title: String, links: [{ _id: false, label: String, url: String }] }],
      default: [],
    },
    socials: { type: [{ _id: false, platform: String, url: String }], default: [] },
    contact: {
      phone: { type: String, default: "" },
      email: { type: String, default: "" },
      address: { type: String, default: "" },
    },
    copyright: { type: String, default: "" },
    paymentNote: { type: String, default: "" },
    showNewsletter: { type: Boolean, default: true },
  },
  opts,
);

export const Footer: Model<IFooter> =
  (mongoose.models.Footer as Model<IFooter>) ?? mongoose.model<IFooter>("Footer", footerSchema);

/* ────────────────────────────── Pages (CMS) ────────────────────────────── */
export interface IPage {
  _id: string;
  title: string;
  slug: string;
  content: string;
  excerpt?: string;
  isPublished: boolean;
  showInFooter: boolean;
  metaTitle?: string;
  metaDescription?: string;
  updatedAt: Date;
}

const pageSchema = new Schema<IPage>(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, index: true, lowercase: true, trim: true },
    content: { type: String, required: true, maxlength: 100000 },
    excerpt: { type: String, maxlength: 400 },
    isPublished: { type: Boolean, default: true, index: true },
    showInFooter: { type: Boolean, default: true },
    metaTitle: { type: String, maxlength: 200 },
    metaDescription: { type: String, maxlength: 320 },
  },
  opts,
);

export const Page: Model<IPage> =
  (mongoose.models.Page as Model<IPage>) ?? mongoose.model<IPage>("Page", pageSchema);

/* ────────────────────────────── Site settings ────────────────────────────── */
export interface ISiteSettings {
  _id: string;
  key: "site";
  siteName: string;
  logo?: string;
  logoDark?: string;
  favicon?: string;
  contactEmail: string;
  phone: string;
  address: string;
  currency: string;
  country: string;
  timezone: string;
  colors: { primary: string; secondary: string; accent: string };
  seo: {
    metaTitle: string;
    metaDescription: string;
    ogImage?: string;
    keywords: string;
    robots: string;
  };
  socials: { facebook: string; instagram: string; youtube: string; tiktok: string };
  /** Floating "Chat on WhatsApp" button. Empty `number` falls back to `phone`. */
  whatsapp: { number: string; enabled: boolean; message: string };
  /**
   * Offline / manual payments. No gateway approval needed: the shopper sends the money to this
   * number or account, types the transaction id at checkout, and the shop verifies it in admin.
   */
  payments: {
    bkash: { enabled: boolean; number: string; accountType: string; instructions: string };
    nagad: { enabled: boolean; number: string; accountType: string; instructions: string };
    bank: {
      enabled: boolean;
      bankName: string;
      accountName: string;
      accountNumber: string;
      branch: string;
      routingNumber: string;
      instructions: string;
    };
    /**
     * Brand artwork overrides. Empty string = use the official file shipped in /public/payments,
     * so these are purely optional and an owner can reset by clearing the field.
     */
    logos: {
      bkash: string;
      nagad: string;
      visa: string;
      mastercard: string;
      bank: string;
    };
  };
  store: {
    codEnabled: boolean;
    /**
     * Switches the gateway (bKash · Card · Nagad) on for shoppers. Off by default:
     * the shop launches as Cash-on-Delivery only, and online payment stays invisible
     * until the merchant has live SSLCommerz credentials.
     */
    gatewayEnabled: boolean;
    lowStockThreshold: number;
    allowGuestCheckout: boolean;
    orderPrefix: string;
    announcement: string;
    announcementEnabled: boolean;
  };
}

const siteSettingsSchema = new Schema<ISiteSettings>(
  {
    key: { type: String, default: "site", unique: true },
    siteName: { type: String, default: "SNIGDHO FASHION" },
    logo: String,
    logoDark: String,
    favicon: String,
    contactEmail: { type: String, default: "hello@snigdho.com" },
    phone: { type: String, default: "+880 1700 000000" },
    address: { type: String, default: "Dhaka, Bangladesh" },
    currency: { type: String, default: "BDT" },
    country: { type: String, default: "Bangladesh" },
    timezone: { type: String, default: "Asia/Dhaka" },
    colors: {
      primary: { type: String, default: "#1c1917" },
      secondary: { type: String, default: "#f4efe7" },
      accent: { type: String, default: "#5b4030" },
    },
    seo: {
      metaTitle: { type: String, default: "SNIGDHO FASHION — Elegance in Every Layer" },
      metaDescription: {
        type: String,
        default:
          "Premium winter fashion from Bangladesh. Shop jackets, coats, sweaters and accessories crafted for elegance and warmth.",
      },
      ogImage: String,
      keywords: { type: String, default: "winter fashion, jackets, sweaters, coats, bangladesh" },
      robots: { type: String, default: "index,follow" },
    },
    socials: {
      facebook: { type: String, default: "" },
      instagram: { type: String, default: "" },
      youtube: { type: String, default: "" },
      tiktok: { type: String, default: "" },
    },
    whatsapp: {
      number: { type: String, default: "", trim: true },
      enabled: { type: Boolean, default: true },
      message: { type: String, default: "", trim: true, maxlength: 400 },
    },
    payments: {
      bkash: {
        enabled: { type: Boolean, default: true },
        number: { type: String, default: "", trim: true },
        accountType: { type: String, default: "Personal", trim: true },
        instructions: { type: String, default: "", trim: true, maxlength: 500 },
      },
      nagad: {
        enabled: { type: Boolean, default: true },
        number: { type: String, default: "", trim: true },
        accountType: { type: String, default: "Personal", trim: true },
        instructions: { type: String, default: "", trim: true, maxlength: 500 },
      },
      bank: {
        enabled: { type: Boolean, default: false },
        bankName: { type: String, default: "", trim: true },
        accountName: { type: String, default: "", trim: true },
        accountNumber: { type: String, default: "", trim: true },
        branch: { type: String, default: "", trim: true },
        routingNumber: { type: String, default: "", trim: true },
        instructions: { type: String, default: "", trim: true, maxlength: 500 },
      },
      logos: {
        bkash: { type: String, default: "", trim: true },
        nagad: { type: String, default: "", trim: true },
        visa: { type: String, default: "", trim: true },
        mastercard: { type: String, default: "", trim: true },
        bank: { type: String, default: "", trim: true },
      },
    },
    store: {
      codEnabled: { type: Boolean, default: true },
      gatewayEnabled: { type: Boolean, default: false },
      lowStockThreshold: { type: Number, default: 5 },
      allowGuestCheckout: { type: Boolean, default: true },
      orderPrefix: { type: String, default: "SNG" },
      announcement: { type: String, default: "Free delivery on orders over ৳3,000 across Bangladesh." },
      announcementEnabled: { type: Boolean, default: true },
    },
  },
  opts,
);

export const SiteSettings: Model<ISiteSettings> =
  (mongoose.models.SiteSettings as Model<ISiteSettings>) ??
  mongoose.model<ISiteSettings>("SiteSettings", siteSettingsSchema);

/* ────────────────────────────── Shipping ────────────────────────────── */
export interface IShippingSettings {
  _id: string;
  key: "shipping";
  insideDhaka: number;
  outsideDhaka: number;
  freeShippingThreshold: number;
  estimatedDelivery: string;
  returnWindowDays: number;
  districtRates: { district: string; charge: number }[];
  zones: { name: string; districts: string[]; charge: number }[];
}

const shippingSchema = new Schema<IShippingSettings>(
  {
    key: { type: String, default: "shipping", unique: true },
    insideDhaka: { type: Number, default: 70, min: 0 },
    outsideDhaka: { type: Number, default: 130, min: 0 },
    freeShippingThreshold: { type: Number, default: 3000, min: 0 },
    estimatedDelivery: { type: String, default: "Inside Dhaka 1–2 days · Outside Dhaka 3–5 days" },
    returnWindowDays: { type: Number, default: 7 },
    districtRates: { type: [{ _id: false, district: String, charge: Number }], default: [] },
    zones: {
      type: [{ _id: false, name: String, districts: [String], charge: Number }],
      default: [],
    },
  },
  opts,
);

export const ShippingSettings: Model<IShippingSettings> =
  (mongoose.models.ShippingSettings as Model<IShippingSettings>) ??
  mongoose.model<IShippingSettings>("ShippingSettings", shippingSchema);

/* ────────────────────────────── Newsletter ────────────────────────────── */
export interface INewsletterSubscriber {
  _id: string;
  email: string;
  isActive: boolean;
  createdAt: Date;
}

const newsletterSchema = new Schema<INewsletterSubscriber>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    isActive: { type: Boolean, default: true },
  },
  opts,
);

export const NewsletterSubscriber: Model<INewsletterSubscriber> =
  (mongoose.models.NewsletterSubscriber as Model<INewsletterSubscriber>) ??
  mongoose.model<INewsletterSubscriber>("NewsletterSubscriber", newsletterSchema);

/* ────────────────────────── Contact messages ────────────────────────── */
export type ContactStatus = "new" | "read" | "replied" | "closed";

export interface IContactMessage {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  status: ContactStatus;
  /** Admin note — what was answered, by whom, when. */
  replyNote?: string;
  /** Where the notification mail stands — proof of delivery, or the relay's own error. */
  deliveryNote?: string;
  repliedAt?: Date | null;
  replies: { subject: string; body: string; sentAt: Date; to: string }[];
  createdAt: Date;
}

const contactMessageSchema = new Schema<IContactMessage>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    phone: { type: String, trim: true, maxlength: 32 },
    subject: { type: String, required: true, trim: true, maxlength: 200 },
    message: { type: String, required: true, maxlength: 4000 },
    status: { type: String, enum: ["new", "read", "replied", "closed"], default: "new", index: true },
    replyNote: { type: String, maxlength: 2000 },
    deliveryNote: { type: String, maxlength: 600 },
    repliedAt: { type: Date, default: null },
    replies: [
      {
        _id: false,
        subject: { type: String, required: true },
        body: { type: String, required: true, maxlength: 8000 },
        to: { type: String, required: true },
        sentAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false },
);
contactMessageSchema.index({ createdAt: -1 });

export const ContactMessage: Model<IContactMessage> =
  (mongoose.models.ContactMessage as Model<IContactMessage>) ??
  mongoose.model<IContactMessage>("ContactMessage", contactMessageSchema);

/* ────────────────────────────── Activity log ────────────────────────────── */
export interface IActivityLog {
  _id: string;
  actor: string;
  actorEmail: string;
  action: string;
  entity: string;
  entityId?: string;
  details?: string;
  createdAt: Date;
}

const activityLogSchema = new Schema<IActivityLog>(
  {
    actor: { type: String, required: true },
    actorEmail: { type: String, required: true },
    action: { type: String, required: true, index: true },
    entity: { type: String, required: true, index: true },
    entityId: String,
    details: { type: String, maxlength: 2000 },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false },
);
activityLogSchema.index({ createdAt: -1 });

export const ActivityLog: Model<IActivityLog> =
  (mongoose.models.ActivityLog as Model<IActivityLog>) ??
  mongoose.model<IActivityLog>("ActivityLog", activityLogSchema);

/* ────────────────────────────── Testimonials ────────────────────────────── */
export interface ITestimonial {
  _id: string;
  name: string;
  location: string;
  quote: string;
  rating: number;
  isActive: boolean;
  order: number;
}

const testimonialSchema = new Schema<ITestimonial>(
  {
    name: { type: String, required: true },
    location: { type: String, default: "" },
    quote: { type: String, required: true, maxlength: 600 },
    rating: { type: Number, default: 5, min: 1, max: 5 },
    isActive: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  opts,
);

export const Testimonial: Model<ITestimonial> =
  (mongoose.models.Testimonial as Model<ITestimonial>) ??
  mongoose.model<ITestimonial>("Testimonial", testimonialSchema);

/* ────────────────────────────── Notifications ────────────────────────────── */
export type NotificationKind =
  | "order_placed"
  | "order_confirmed"
  | "order_approved"
  | "order_status"
  | "payment"
  | "account"
  | "newsletter";

export interface INotification {
  _id: string;
  user: Ref;
  kind: NotificationKind;
  title: string;
  message: string;
  /** Where clicking the notification takes the customer. */
  href?: string;
  /** Set for order-related notifications so we can de-duplicate per status. */
  order?: Ref | null;
  statusKey?: string;
  readAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    kind: {
      type: String,
      enum: ["order_placed", "order_confirmed", "order_approved", "order_status", "payment", "account", "newsletter"],
      default: "order_status",
    },
    title: { type: String, required: true, maxlength: 160 },
    message: { type: String, required: true, maxlength: 600 },
    href: { type: String, maxlength: 300 },
    order: { type: Schema.Types.ObjectId, ref: "Order", default: null },
    statusKey: { type: String, maxlength: 40 },
    readAt: { type: Date, default: null },
  },
  opts,
);
notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ user: 1, readAt: 1 });

export const Notification: Model<INotification> =
  (mongoose.models.Notification as Model<INotification>) ??
  mongoose.model<INotification>("Notification", notificationSchema);
