import { z } from "zod";

/* ────────────────────────────── helpers ────────────────────────────── */
export const objectId = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid identifier");

const optionalObjectId = z.union([objectId, z.literal("")]).optional();

export const imageUrl = z
  .string()
  .min(1, "Image is required")
  .refine(
    (value) =>
      /^https?:\/\//.test(value) || value.startsWith("/") || value.startsWith("data:image/"),
    "Must be a valid URL or local path",
  );

/* ────────────────────────────── auth ────────────────────────────── */
export const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  phone: z
    .string()
    .trim()
    .regex(/^(\+?880|0)1[3-9]\d{8}$/, "Enter a valid Bangladeshi phone number")
    .optional()
    .or(z.literal("")),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password is too long")
    .regex(/[A-Za-z]/, "Include at least one letter")
    .regex(/\d/, "Include at least one number"),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(1, "Enter your password"),
  next: z.string().optional(),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10, "Invalid reset token"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Za-z]/, "Include at least one letter")
    .regex(/\d/, "Include at least one number"),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password"),
  newPassword: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Za-z]/, "Include at least one letter")
    .regex(/\d/, "Include at least one number"),
});

export const profileSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(120),
  phone: z.string().trim().max(32).optional().or(z.literal("")),
});

export const addressSchema = z.object({
  label: z.string().trim().max(40).optional().or(z.literal("")),
  fullName: z.string().trim().min(2, "Enter the recipient name"),
  phone: z
    .string()
    .trim()
    .regex(/^(\+?880|0)1[3-9]\d{8}$/, "Enter a valid Bangladeshi phone number"),
  district: z.string().trim().min(1, "Select a district"),
  city: z.string().trim().min(1, "Enter city / area"),
  area: z.string().trim().max(120).optional().or(z.literal("")),
  address: z.string().trim().min(8, "Enter the full address"),
  isDefault: z.boolean().optional(),
});

/* ────────────────────────────── catalog ────────────────────────────── */
export const shopSectionEnum = z.enum(["men", "women", "both"]);

export const categorySchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  slug: z.string().trim().min(1, "Slug is required").max(120).regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers and dashes"),
  section: shopSectionEnum.default("both"),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  image: z.string().trim().optional().or(z.literal("")),
  parent: optionalObjectId,
  order: z.coerce.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
  showInNav: z.boolean().default(true),
  metaTitle: z.string().trim().max(200).optional().or(z.literal("")),
  metaDescription: z.string().trim().max(320).optional().or(z.literal("")),
});

export const collectionSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(150),
  section: z.enum(["men", "women", "both"]).default("both"),
  slug: z.string().trim().min(1, "Slug is required").max(150).regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers and dashes"),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  banner: z.string().trim().optional().or(z.literal("")),
  order: z.coerce.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
  featured: z.boolean().default(false),
  metaTitle: z.string().trim().max(200).optional().or(z.literal("")),
  metaDescription: z.string().trim().max(320).optional().or(z.literal("")),
});

const variantSchema = z.object({
  sku: z.string().trim().min(1, "SKU is required"),
  size: z.string().trim().min(1, "Size is required"),
  color: z.string().trim().min(1, "Colour is required"),
  colorHex: z.string().trim().optional(),
  stock: z.coerce.number().int().min(0).default(0),
  price: z.coerce.number().min(0).optional(),
  compareAtPrice: z.coerce.number().min(0).optional(),
});

export const productSchema = z.object({
  name: z.string().trim().min(2, "Product name is required").max(200),
  slug: z.string().trim().min(1, "Slug is required").max(200).regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers and dashes"),
  sku: z.string().trim().min(1, "SKU is required").max(60),
  shortDescription: z.string().trim().max(400).optional().or(z.literal("")),
  description: z.string().trim().min(10, "Description must be at least 10 characters").max(20000),
  price: z.coerce.number().min(0, "Price must be positive"),
  compareAtPrice: z.coerce.number().min(0).optional().nullable(),
  costPrice: z.coerce.number().min(0).optional().nullable(),
  images: z.array(imageUrl).min(1, "Upload at least one image").max(8, "Maximum 8 images"),
  section: shopSectionEnum.default("both"),
  category: objectId,
  subcategory: optionalObjectId,
  /** Extra categories beyond the primary one. */
  categories: z.array(objectId).default([]),
  subcategories: z.array(objectId).default([]),
  collections: z.array(objectId).default([]),
  tags: z.array(z.string().trim()).default([]),
  sizes: z.array(z.string().trim()).default([]),
  colors: z
    .array(z.object({ name: z.string().trim().min(1), hex: z.string().trim().min(3) }))
    .default([]),
  variants: z.array(variantSchema).default([]),
  lowStockThreshold: z.coerce.number().int().min(0).default(5),
  weight: z.coerce.number().min(0).optional().nullable(),
  status: z.enum(["draft", "published"]).default("draft"),
  isFeatured: z.boolean().default(false),
  isNewArrival: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  returnPolicy: z.string().trim().max(1000).optional().or(z.literal("")),
  metaTitle: z.string().trim().max(200).optional().or(z.literal("")),
  metaDescription: z.string().trim().max(320).optional().or(z.literal("")),
});

/* ────────────────────────────── content ────────────────────────────── */
export const heroSlideSchema = z.object({
  eyebrow: z.string().trim().max(120).optional().or(z.literal("")),
  heading: z.string().trim().min(2, "Heading is required").max(200),
  description: z.string().trim().max(600).optional().or(z.literal("")),
  buttonText: z.string().trim().max(60).default("Shop Collection"),
  buttonUrl: z.string().trim().min(1).default("/shop"),
  desktopImage: imageUrl,
  mobileImage: z.string().trim().optional().or(z.literal("")),
  align: z.enum(["left", "right"]).default("right"),
  order: z.coerce.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

export const bannerSchema = z.object({
  title: z.string().trim().min(2, "Title is required").max(160),
  subtitle: z.string().trim().max(120).optional().or(z.literal("")),
  description: z.string().trim().max(600).optional().or(z.literal("")),
  image: imageUrl,
  ctaLabel: z.string().trim().max(60).optional().or(z.literal("")),
  ctaUrl: z.string().trim().max(300).optional().or(z.literal("")),
  placement: z.enum(["homepage_mid", "homepage_strip"]).default("homepage_mid"),
  order: z.coerce.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

export const homepageSectionSchema = z.object({
  type: z.enum([
    "featured_categories",
    "new_arrivals",
    "banner",
    "best_sellers",
    "featured_collections",
    "special_offers",
    "testimonials",
    "newsletter",
  ]),
  title: z.string().trim().max(160).optional().or(z.literal("")),
  subtitle: z.string().trim().max(400).optional().or(z.literal("")),
  limit: z.coerce.number().int().min(1).max(24).default(8),
  order: z.coerce.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
  products: z.array(objectId).default([]),
  categories: z.array(objectId).default([]),
  collections: z.array(objectId).default([]),
});

export const navItemSchema = z.object({
  label: z.string().trim().min(1, "Label is required").max(60),
  url: z.string().trim().min(1, "URL is required").max(300),
  layout: z.enum(["auto", "mega", "list", "plain"]).default("auto"),
  children: z
    .array(z.object({ label: z.string().trim().min(1), url: z.string().trim().min(1) }))
    .default([]),
  order: z.coerce.number().int().min(0).default(0),
  isVisible: z.boolean().default(true),
});

export const footerSchema = z.object({
  description: z.string().trim().max(600).default(""),
  columns: z
    .array(
      z.object({
        title: z.string().trim().min(1),
        links: z.array(z.object({ label: z.string().trim().min(1), url: z.string().trim().min(1) })),
      }),
    )
    .default([]),
  socials: z.array(z.object({ platform: z.string().trim(), url: z.string().trim() })).default([]),
  contact: z.object({
    phone: z.string().trim().default(""),
    email: z.string().trim().default(""),
    address: z.string().trim().default(""),
  }),
  copyright: z.string().trim().max(300).default(""),
  paymentNote: z.string().trim().max(300).default(""),
  showNewsletter: z.boolean().default(true),
});

export const pageSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  slug: z.string().trim().min(1, "Slug is required").max(200).regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers and dashes"),
  content: z.string().trim().min(1, "Content is required").max(100000),
  excerpt: z.string().trim().max(400).optional().or(z.literal("")),
  isPublished: z.boolean().default(true),
  showInFooter: z.boolean().default(true),
  metaTitle: z.string().trim().max(200).optional().or(z.literal("")),
  metaDescription: z.string().trim().max(320).optional().or(z.literal("")),
});

export const testimonialSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  location: z.string().trim().max(120).optional().or(z.literal("")),
  quote: z.string().trim().min(5, "Quote is required").max(600),
  rating: z.coerce.number().int().min(1).max(5).default(5),
  order: z.coerce.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

/* ────────────────────────────── commerce ────────────────────────────── */
export const couponSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(3, "Code must be at least 3 characters")
    .max(30)
    .regex(/^[A-Z0-9_-]+$/, "Use letters, numbers, dash or underscore"),
  description: z.string().trim().max(300).optional().or(z.literal("")),
  type: z.enum(["percentage", "fixed"]),
  value: z.coerce.number().min(0, "Value must be positive"),
  minOrderAmount: z.coerce.number().min(0).default(0),
  maxDiscount: z.coerce.number().min(0).optional().nullable(),
  startsAt: z.string().optional().nullable(),
  expiresAt: z.string().optional().nullable(),
  usageLimit: z.coerce.number().int().min(0).optional().nullable(),
  perCustomerLimit: z.coerce.number().int().min(1).default(1),
  appliesTo: z.enum(["all", "categories", "products"]).default("all"),
  categories: z.array(objectId).default([]),
  products: z.array(objectId).default([]),
  isActive: z.boolean().default(true),
});

export const shippingSchema = z.object({
  insideDhaka: z.coerce.number().min(0),
  outsideDhaka: z.coerce.number().min(0),
  freeShippingThreshold: z.coerce.number().min(0),
  estimatedDelivery: z.string().trim().max(300),
  returnWindowDays: z.coerce.number().int().min(0).max(90),
  districtRates: z.array(z.object({ district: z.string().trim().min(1), charge: z.coerce.number().min(0) })).default([]),
  zones: z
    .array(z.object({ name: z.string().trim().min(1), districts: z.array(z.string().trim()), charge: z.coerce.number().min(0) }))
    .default([]),
});

export const siteSettingsSchema = z.object({
  siteName: z.string().trim().min(1).max(120),
  logo: z.string().trim().optional().or(z.literal("")),
  favicon: z.string().trim().optional().or(z.literal("")),
  contactEmail: z.string().trim().email("Enter a valid email"),
  phone: z.string().trim().min(4).max(40),
  address: z.string().trim().max(300),
  currency: z.string().trim().min(1).max(8),
  country: z.string().trim().min(1).max(80),
  timezone: z.string().trim().min(1).max(60),
  colors: z.object({
    primary: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, "Use a hex colour"),
    secondary: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, "Use a hex colour"),
    accent: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, "Use a hex colour"),
  }),
  seo: z.object({
    metaTitle: z.string().trim().max(200),
    metaDescription: z.string().trim().max(320),
    ogImage: z.string().trim().optional().or(z.literal("")),
    keywords: z.string().trim().max(300),
    robots: z.string().trim().max(80),
  }),
  socials: z.object({
    facebook: z.string().trim().optional().or(z.literal("")),
    instagram: z.string().trim().optional().or(z.literal("")),
    youtube: z.string().trim().optional().or(z.literal("")),
    tiktok: z.string().trim().optional().or(z.literal("")),
  }),
  whatsapp: z
    .object({
      number: z.string().trim().max(32).optional().or(z.literal("")),
      enabled: z.boolean().default(true),
      message: z.string().trim().max(400).optional().or(z.literal("")),
    })
    .default({ enabled: true }),
  payments: z
    .object({
      bkash: z.object({
        enabled: z.boolean().default(true),
        number: z.string().trim().max(32).optional().or(z.literal("")),
        accountType: z.string().trim().max(40).optional().or(z.literal("")),
        instructions: z.string().trim().max(500).optional().or(z.literal("")),
      }),
      nagad: z.object({
        enabled: z.boolean().default(true),
        number: z.string().trim().max(32).optional().or(z.literal("")),
        accountType: z.string().trim().max(40).optional().or(z.literal("")),
        instructions: z.string().trim().max(500).optional().or(z.literal("")),
      }),
      bank: z.object({
        enabled: z.boolean().default(false),
        bankName: z.string().trim().max(120).optional().or(z.literal("")),
        accountName: z.string().trim().max(120).optional().or(z.literal("")),
        accountNumber: z.string().trim().max(60).optional().or(z.literal("")),
        branch: z.string().trim().max(120).optional().or(z.literal("")),
        routingNumber: z.string().trim().max(40).optional().or(z.literal("")),
        instructions: z.string().trim().max(500).optional().or(z.literal("")),
      }),
      logos: z
        .object({
          bkash: z.string().trim().max(500).optional().or(z.literal("")),
          nagad: z.string().trim().max(500).optional().or(z.literal("")),
          visa: z.string().trim().max(500).optional().or(z.literal("")),
          mastercard: z.string().trim().max(500).optional().or(z.literal("")),
          bank: z.string().trim().max(500).optional().or(z.literal("")),
        })
        .optional(),
    })
    .optional(),
  store: z.object({
    codEnabled: z.boolean(),
    gatewayEnabled: z.boolean().default(false),
    lowStockThreshold: z.coerce.number().int().min(0),
    allowGuestCheckout: z.boolean(),
    orderPrefix: z.string().trim().min(1).max(8),
    announcement: z.string().trim().max(300),
    announcementEnabled: z.boolean(),
  }),
});

/* ────────────────────────────── orders ────────────────────────────── */
export const checkoutSchema = z.object({
  customer: z.object({
    name: z.string().trim().min(2, "Enter your full name").max(120),
    phone: z
      .string()
      .trim()
      .regex(/^(\+?880|0)1[3-9]\d{8}$/, "Enter a valid Bangladeshi phone number"),
    email: z.string().trim().toLowerCase().email("Enter a valid email").optional().or(z.literal("")),
  }),
  shippingAddress: z.object({
    district: z.string().trim().min(1, "Select a district"),
    city: z.string().trim().min(1, "Enter your city / area"),
    area: z.string().trim().max(120).optional().or(z.literal("")),
    address: z.string().trim().min(8, "Enter your full address"),
    note: z.string().trim().max(300).optional().or(z.literal("")),
  }),
  items: z
    .array(
      z.object({
        productId: objectId,
        size: z.string().trim().default(""),
        color: z.string().trim().default(""),
        quantity: z.coerce.number().int().min(1).max(99),
      }),
    )
    .min(1, "Your cart is empty"),
  couponCode: z.string().trim().max(30).optional().or(z.literal("")),
  paymentMethod: z.enum(["cod", "bkash", "nagad", "bank", "card"]).default("cod"),
  /** Manual payments carry the transaction id the shopper was sent to copy. */
  paymentRef: z.string().trim().max(120).optional().or(z.literal("")),
}).refine(
  (value) =>
    value.paymentMethod === "cod" ||
    value.paymentMethod === "card" ||
    Boolean(value.paymentRef && value.paymentRef.trim().length >= 4),
  { path: ["paymentRef"], message: "Enter the transaction ID from your payment." },
);

export const orderStatusSchema = z.object({
  status: z.enum(["pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "returned"]),
  note: z.string().trim().max(500).optional().or(z.literal("")),
  paymentStatus: z.enum(["unpaid", "paid", "refunded"]).optional(),
});

export const courierSchema = z.object({
  name: z.string().trim().min(2, "Give the courier a name.").max(120),
  logo: z.string().trim().max(500).optional().or(z.literal("")),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  website: z.string().trim().max(200).optional().or(z.literal("")),
  trackingUrlPattern: z.string().trim().max(300).optional().or(z.literal("")),
  deliveryCharge: z.coerce.number().min(0).default(0),
  codCharge: z.coerce.number().min(0).default(0),
  coverage: z.string().trim().max(200).optional().or(z.literal("")),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
  isActive: z.boolean().default(true),
  order: z.coerce.number().default(0),
});

/** Handing a parcel to a courier from Admin → Orders. */
export const orderCourierSchema = z.object({
  partner: z.string().trim().optional().or(z.literal("")),
  name: z.string().trim().max(120).optional().or(z.literal("")),
  trackingCode: z.string().trim().max(80).optional().or(z.literal("")),
});

export const orderNotesSchema = z.object({
  adminNotes: z.string().trim().max(4000).optional().or(z.literal("")),
});

export const reviewSchema = z.object({
  productId: objectId,
  name: z.string().trim().min(2, "Enter your name").max(120),
  rating: z.coerce.number().int().min(1, "Choose a rating").max(5),
  title: z.string().trim().max(160).optional().or(z.literal("")),
  comment: z.string().trim().min(5, "Write a short review").max(2000),
});

export const reviewModerationSchema = z.object({
  isApproved: z.boolean(),
});

export const newsletterSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
});

export const adminUserSchema = z.object({
  name: z.string().trim().min(2, "Enter a name").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Za-z]/, "Include at least one letter")
    .regex(/\d/, "Include at least one number")
    .optional()
    .or(z.literal("")),
  role: z.enum(["super_admin", "admin", "manager", "editor", "order_manager"]),
  isActive: z.boolean().default(true),
});

export const trackOrderSchema = z.object({
  orderNumber: z.string().trim().min(3, "Enter your order number"),
  phone: z.string().trim().min(6, "Enter the phone used at checkout"),
});

export const reorderSchema = z.object({
  ids: z.array(objectId).min(1),
});
