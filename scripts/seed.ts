/**
 * Idempotent seed script.
 *   npx tsx scripts/seed.ts
 *
 * Creates: site settings, footer, nav, hero slides, categories, collections,
 * homepage sections, shipping, coupons, testimonials, pages, super admin,
 * demo products and a demo customer.
 *
 * Safe to run multiple times — existing documents are updated, not duplicated.
 */
import { config } from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

config({ path: ".env.local" });
config();

const MONGODB_URI = process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017/snigdho";
const ADMIN_EMAIL = (process.env.INITIAL_ADMIN_EMAIL ?? "admin@snigdho.com").toLowerCase();
const ADMIN_PASSWORD = process.env.INITIAL_ADMIN_PASSWORD ?? "";
const ADMIN_NAME = process.env.INITIAL_ADMIN_NAME ?? "Super Admin";

/* Imported after env is loaded so the models module can resolve config. */
async function main() {
  const {
    User, Category, Collection, Product, HeroSlide, Banner, HomepageSection, NavItem, Footer,
    Page, SiteSettings, ShippingSettings, Coupon, Testimonial, Product: ProductModel,
  } = await import("../src/models");

  await mongoose.connect(MONGODB_URI);
  console.log("✔ connected to", MONGODB_URI.replace(/\/\/[^@]*@/, "//***@"));

  /* ── Super admin ── */
  if (!ADMIN_PASSWORD) {
    console.warn("! INITIAL_ADMIN_PASSWORD is empty — skipping admin creation.");
  } else {
    const existing = await User.findOne({ email: ADMIN_EMAIL });
    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
    if (existing) {
      existing.name = ADMIN_NAME;
      existing.role = "super_admin";
      existing.isActive = true;
      (existing as unknown as { passwordHash: string }).passwordHash = passwordHash;
      await existing.save();
      console.log(`✔ super admin updated: ${ADMIN_EMAIL}`);
    } else {
      await User.create({
        name: ADMIN_NAME,
        email: ADMIN_EMAIL,
        passwordHash,
        role: "super_admin",
        emailVerified: true,
      });
      console.log(`✔ super admin created: ${ADMIN_EMAIL}`);
    }
  }

  /* ── Demo customer ── */
  const customerEmail = "customer@snigdho.com";
  if (!(await User.findOne({ email: customerEmail }))) {
    await User.create({
      name: "Ayesha Rahman",
      email: customerEmail,
      phone: "+8801712345678",
      passwordHash: await bcrypt.hash("Customer@2026", 12),
      role: "customer",
      emailVerified: true,
    });
    console.log(`✔ demo customer: ${customerEmail} / Customer@2026`);
  }

  /* ── Settings ── */
  await SiteSettings.findOneAndUpdate(
    { key: "site" },
    {
      $set: {
        key: "site",
        siteName: "SNIGDHO FASHION",
        contactEmail: "hello@snigdho.com",
        phone: "+880 1700 000000",
        address: "House 12, Road 5, Gulshan 1, Dhaka 1212, Bangladesh",
        currency: "BDT",
        country: "Bangladesh",
        timezone: "Asia/Dhaka",
        seo: {
          metaTitle: "SNIGDHO FASHION — Elegance in Every Layer",
          metaDescription:
            "Premium winter fashion from Bangladesh. Shop jackets, coats, sweaters, hoodies and accessories crafted for elegance and warmth.",
          keywords: "winter fashion bangladesh, coat, sweater, jacket, premium winter wear dhaka",
          robots: "index,follow",
          ogImage: "/images/hero-1.jpg",
        },
        socials: {
          facebook: "https://facebook.com/snigdho",
          instagram: "https://instagram.com/snigdho",
          youtube: "",
          tiktok: "",
        },
        store: {
          codEnabled: true,
          lowStockThreshold: 5,
          allowGuestCheckout: true,
          orderPrefix: "SNG",
          announcement: "Free delivery on orders over ৳3,000 across Bangladesh.",
          announcementEnabled: true,
        },
      },
    },
    { upsert: true },
  );
  console.log("✔ site settings");

  await ShippingSettings.findOneAndUpdate(
    { key: "shipping" },
    {
      $set: {
        key: "shipping",
        insideDhaka: 70,
        outsideDhaka: 130,
        freeShippingThreshold: 3000,
        estimatedDelivery: "Inside Dhaka 1–2 days · Outside Dhaka 3–5 days",
        returnWindowDays: 7,
        districtRates: [
          { district: "Gazipur", charge: 90 },
          { district: "Narayanganj", charge: 90 },
          { district: "Chattogram", charge: 150 },
          { district: "Sylhet", charge: 160 },
          { district: "Cox's Bazar", charge: 180 },
        ],
        zones: [],
      },
    },
    { upsert: true },
  );
  console.log("✔ shipping settings");

  /* ── Categories ── */
  const categorySeed = [
    { name: "Jackets", slug: "jackets", image: "/images/products/jacket-1.jpg", description: "Structured outerwear built for cold mornings." },
    { name: "Coats", slug: "coats", image: "/images/products/coat-1.jpg", description: "Longline wool and cashmere blends." },
    { name: "Sweaters", slug: "sweaters", image: "/images/products/sweater-1.jpg", description: "Cable knits and fine-gauge merino." },
    { name: "Hoodies", slug: "hoodies", image: "/images/products/hoodie-1.jpg", description: "Everyday fleece with a refined cut." },
    { name: "Sweatshirts", slug: "sweatshirts", image: "/images/products/hoodie-1.jpg", description: "Heavyweight cotton essentials." },
    { name: "Cardigans", slug: "cardigans", image: "/images/products/cardigan-1.jpg", description: "Layer-ready button-ups." },
    /*
     * Accessories used to be one shared bucket. They are split per shop now: a watch or a belt
     * belongs to one wardrobe, not both, and Cosmetics only ever belongs to Women's Fashion.
     */
    { name: "Accessories", slug: "accessories", section: "both", image: "/images/products/scarf-1.jpg", description: "Scarves, caps and finishing touches." },
    { name: "Watches", slug: "mens-watches", section: "men", parent: "accessories", image: "/images/products/mens-watch-chrono.jpg", description: "Steel chronographs and leather-strap dress watches." },
    { name: "Belts & Wallets", slug: "mens-belts-wallets", section: "men", parent: "accessories", image: "/images/products/scarf-1.jpg", description: "Full-grain leather, made to age well." },
    { name: "Watches", slug: "womens-watches", section: "women", parent: "accessories", image: "/images/products/womens-watch-rose.jpg", description: "Mesh bands, mother-of-pearl dials." },
    { name: "Sunglasses", slug: "womens-sunglasses", section: "women", parent: "accessories", image: "/images/products/womens-sunglasses-tortoise.jpg", description: "Cat-eye and oversized frames with UV400 lenses." },
    { name: "Cosmetics", slug: "womens-cosmetics", section: "women", image: "/images/products/lipstick-set.jpg", description: "Lip, cheek, eye and fragrance — the finishing touches." },
    { name: "Lips", slug: "cosmetics-lips", section: "women", parent: "womens-cosmetics", image: "/images/products/lipstick-set.jpg", description: "Matte, satin and gloss." },
    { name: "Face", slug: "cosmetics-face", section: "women", parent: "womens-cosmetics", image: "/images/products/blush-palette.jpg", description: "Blush, highlighter and palettes." },
    { name: "Eyes", slug: "cosmetics-eyes", section: "women", parent: "womens-cosmetics", image: "/images/products/eyeshadow-palette.jpg", description: "Neutral palettes for every day." },
    { name: "Fragrance", slug: "cosmetics-fragrance", section: "women", parent: "womens-cosmetics", image: "/images/products/perfume-bottle.jpg", description: "Eau de parfum, softly layered." },
  ];

  /** Parent categories are created first so a child can point at its parent's `_id`. */
  const CATEGORY_ORDER = [
    "accessories", "womens-cosmetics",
    "mens-watches", "mens-belts-wallets",
    "womens-watches", "womens-sunglasses",
    "cosmetics-lips", "cosmetics-face", "cosmetics-eyes", "cosmetics-fragrance",
  ];

  const categoryIds: Record<string, mongoose.Types.ObjectId> = {};
  const ordered = [
    ...categorySeed.filter((cat) => !cat.parent),
    ...categorySeed.filter((cat) => cat.parent),
  ];
  for (const [i, cat] of ordered.entries()) {
    void CATEGORY_ORDER;
    const doc = await Category.findOneAndUpdate(
      { slug: cat.slug },
      {
        $set: {
          ...cat,
          parent: cat.parent ? (categoryIds[cat.parent] ?? null) : null,
          section: cat.section ?? "both",
          order: i,
          isActive: true,
          showInNav: true,
        },
      },
      { upsert: true, new: true },
    );
    categoryIds[cat.slug] = doc._id as unknown as mongoose.Types.ObjectId;
  }
  console.log(`✔ ${categorySeed.length} categories`);

  /* ── Collections ── */
  const collectionSeed = [
    { name: "The Winter Edit", slug: "the-winter-edit", banner: "/images/hero-1.jpg", description: "Our signature cold-weather layering system.", featured: true },
    { name: "Quiet Neutrals", slug: "quiet-neutrals", banner: "/images/hero-2.jpg", description: "Ivory, oat and camel tones for everyday ease.", featured: true },
    { name: "Evening Layers", slug: "evening-layers", banner: "/images/hero-3.jpg", description: "Tailored pieces for after dark.", featured: true },
  ];
  const collectionIds: Record<string, mongoose.Types.ObjectId> = {};
  for (const [i, col] of collectionSeed.entries()) {
    const doc = await Collection.findOneAndUpdate(
      { slug: col.slug },
      { $set: { ...col, order: i, isActive: true } },
      { upsert: true, new: true },
    );
    collectionIds[col.slug] = doc._id as unknown as mongoose.Types.ObjectId;
  }
  console.log(`✔ ${collectionSeed.length} collections`);

  /* ── Products ── */
  const productSeed = [
    {
      name: "Camel Wool Overcoat", slug: "camel-wool-overcoat", sku: "SNG-COAT-001",
      category: "coats", images: ["/images/products/coat-1.jpg", "/images/hero-1.jpg"],
      price: 8900, compareAtPrice: 11500, section: "women", shortDescription: "A tailored double-faced wool overcoat in warm camel.",
      description:
        "Cut from double-faced Italian wool, this overcoat falls just below the knee with a relaxed shoulder and clean lapel. Fully lined in cupro for a smooth drape, it layers effortlessly over knitwear. Made for Dhaka mornings and winter travel alike.",
      sizes: ["S", "M", "L", "XL"], colors: [{ name: "Camel", hex: "#b08b62" }, { name: "Charcoal", hex: "#3a3a3a" }],
      tags: ["wool", "coat", "outerwear", "winter"], featured: true, newArrival: true, bestSeller: true, sold: 128,
    },
    {
      name: "Cream Cable Knit Sweater", slug: "cream-cable-knit-sweater", sku: "SNG-SWT-002",
      category: "sweaters", images: ["/images/products/sweater-1.jpg"],
      price: 3450, compareAtPrice: 4300, section: "women", shortDescription: "Chunky cable knit in undyed cream merino.",
      description:
        "Hand-finished cable knit in extra-fine merino wool. The relaxed body and slightly dropped shoulder keep it comfortable, while the ribbed cuffs hold their shape season after season.",
      sizes: ["XS", "S", "M", "L"], colors: [{ name: "Cream", hex: "#efe6d6" }, { name: "Oat", hex: "#d8c7ac" }],
      tags: ["sweater", "knit", "merino"], featured: true, newArrival: true, bestSeller: true, sold: 210,
    },
    {
      name: "Suede Winter Jacket", slug: "suede-winter-jacket", sku: "SNG-JKT-003",
      category: "jackets", images: ["/images/products/jacket-1.jpg"],
      price: 7200, compareAtPrice: 8600, section: "men", shortDescription: "Buttery suede with a quilted lining.",
      description:
        "A cropped suede jacket with a quilted interior for real warmth without bulk. The collar sits upright or folded, and the matte hardware keeps the look quiet.",
      sizes: ["S", "M", "L"], colors: [{ name: "Espresso", hex: "#4a3527" }, { name: "Sand", hex: "#c2ab8c" }],
      tags: ["jacket", "suede", "outerwear"], featured: true, newArrival: false, bestSeller: true, sold: 74,
    },
    {
      name: "Heavyweight Fleece Hoodie", slug: "heavyweight-fleece-hoodie", sku: "SNG-HOD-004",
      category: "hoodies", images: ["/images/products/hoodie-1.jpg"],
      price: 2450, compareAtPrice: 3100, section: "men", shortDescription: "Brushed-back fleece with a structured hood.",
      description:
        "Cut from 420gsm brushed fleece, this hoodie keeps its shape through repeated washing. Double-layer hood, flat drawcords, and a slightly boxy body.",
      sizes: ["S", "M", "L", "XL"], colors: [{ name: "Oatmeal", hex: "#d9cdb8" }, { name: "Ink", hex: "#232323" }],
      tags: ["hoodie", "fleece", "everyday"], featured: false, newArrival: true, bestSeller: true, sold: 305,
    },
    {
      name: "Cashmere Blend Scarf", slug: "cashmere-blend-scarf", sku: "SNG-ACC-005",
      category: "accessories", images: ["/images/products/scarf-1.jpg"],
      price: 1850, compareAtPrice: 2400, section: "both", shortDescription: "A generous wrap in soft cashmere blend.",
      description:
        "Woven in a 70% wool / 30% cashmere blend with hand-knotted fringe. Long enough to wrap twice, light enough to wear indoors.",
      sizes: ["One Size"], colors: [{ name: "Camel", hex: "#b8946a" }, { name: "Ivory", hex: "#f0e8da" }],
      tags: ["scarf", "cashmere", "accessory"], featured: true, newArrival: false, bestSeller: false, sold: 96,
    },
    {
      name: "Oversized Wool Cardigan", slug: "oversized-wool-cardigan", sku: "SNG-CRD-006",
      category: "cardigans", images: ["/images/products/cardigan-1.jpg"],
      price: 3950, compareAtPrice: 4900, shortDescription: "Relaxed cardigan with horn buttons.",
      description:
        "An easy, oversized cardigan in a wool-rich blend. Horn-effect buttons, patch pockets and a soft hand-feel make it the layer you reach for daily.",
      sizes: ["S", "M", "L"], colors: [{ name: "Stone", hex: "#cfc3b0" }, { name: "Camel", hex: "#b08b62" }],
      tags: ["cardigan", "wool", "layer"], featured: false, newArrival: true, bestSeller: false, sold: 58,
    },
    {
      name: "Essential Cotton Sweatshirt", slug: "essential-cotton-sweatshirt", sku: "SNG-SWS-007",
      category: "sweatshirts", images: ["/images/products/hoodie-1.jpg"],
      price: 1950, compareAtPrice: null, shortDescription: "Clean crew neck in heavyweight cotton.",
      description:
        "Our everyday sweatshirt: heavyweight loopback cotton, set-in sleeves, ribbed trims. No branding, no noise — just a good fit.",
      sizes: ["S", "M", "L", "XL"], colors: [{ name: "Off White", hex: "#f2eee6" }, { name: "Grey", hex: "#9c9a96" }],
      tags: ["sweatshirt", "cotton", "basic"], featured: false, newArrival: false, bestSeller: false, sold: 41,
    },
    /* ── Women's Fashion: watches, sunglasses ── */
    {
      name: "Rose Mesh Watch", slug: "rose-mesh-watch", sku: "SNG-WAT-101",
      category: "womens-watches", images: ["/images/products/womens-watch-rose.jpg"],
      price: 4200, compareAtPrice: 5400, shortDescription: "Rose-gold mesh with a mother-of-pearl dial.",
      description:
        "A 32 mm rose-gold case on a fine Milanese mesh band, with a mother-of-pearl dial that catches light the way linen does at dusk. Sapphire-coated glass, 3 ATM water resistance and a fold-over clasp that sits flat on the wrist.",
      sizes: ["One Size"], colors: [{ name: "Rose Gold", hex: "#c9a08a" }],
      tags: ["watch", "mesh", "accessory"], section: "women", featured: true, newArrival: true, bestSeller: false, sold: 41,
    },
    {
      name: "Ivory Leather Strap Watch", slug: "ivory-leather-strap-watch", sku: "SNG-WAT-102",
      category: "womens-watches", images: ["/images/products/womens-watch-ivory.jpg"],
      price: 2900, compareAtPrice: 3600, shortDescription: "Slim ivory leather strap, brushed steel case.",
      description:
        "Minimal by design: a 30 mm brushed-steel case, a clean white dial with applied indices, and a slim ivory leather strap that softens with wear. Japanese quartz movement, 3 ATM.",
      sizes: ["One Size"], colors: [{ name: "Ivory", hex: "#efe6d9" }, { name: "Tan", hex: "#b98a5e" }],
      tags: ["watch", "minimal", "accessory"], section: "women", featured: false, newArrival: true, bestSeller: false, sold: 27,
    },
    {
      name: "Tortoise Cat-Eye Sunglasses", slug: "tortoise-cat-eye-sunglasses", sku: "SNG-SUN-101",
      category: "womens-sunglasses", images: ["/images/products/womens-sunglasses-tortoise.jpg"],
      price: 1650, compareAtPrice: 2200, shortDescription: "Gradient lenses in a warm tortoise frame.",
      description:
        "A gently lifted cat-eye in hand-polished tortoise acetate, with gradient brown lenses and UV400 protection. Light enough to forget you are wearing them, structured enough to hold their shape.",
      sizes: ["One Size"], colors: [{ name: "Tortoise", hex: "#8a5a2b" }],
      tags: ["sunglasses", "cat-eye", "accessory"], section: "women", featured: true, newArrival: true, bestSeller: false, sold: 58,
    },
    {
      name: "Black Oversized Sunglasses", slug: "black-oversized-sunglasses", sku: "SNG-SUN-102",
      category: "womens-sunglasses", images: ["/images/products/womens-sunglasses-black.jpg"],
      price: 1850, compareAtPrice: 2400, shortDescription: "Square black frames, grey UV400 lenses.",
      description:
        "Oversized square acetate frames in deep black with smoke-grey lenses. Comes with a hard case and a microfibre pouch — the pair that lives in your bag all summer.",
      sizes: ["One Size"], colors: [{ name: "Black", hex: "#1c1a18" }],
      tags: ["sunglasses", "oversized", "accessory"], section: "women", featured: false, newArrival: false, bestSeller: true, sold: 72,
    },

    /* ── Women's Fashion: cosmetics ── */
    {
      name: "Velvet Matte Lip Trio", slug: "velvet-matte-lip-trio", sku: "SNG-COS-201",
      category: "cosmetics-lips", images: ["/images/products/lipstick-set.jpg"],
      price: 1450, compareAtPrice: 1900, shortDescription: "Three matte shades — brick, rose and nude.",
      description:
        "A trio of weightless matte lipsticks in brick red, dusty rose and warm nude. Eight-hour colour that does not dry the lips, in slim gold cases that are easy to carry.",
      sizes: ["One Size"], colors: [{ name: "Trio Set", hex: "#8a2b2b" }],
      tags: ["makeup", "lipstick", "cosmetics"], section: "women", featured: true, newArrival: true, bestSeller: true, sold: 164,
    },
    {
      name: "Rose Glow Blush & Highlighter", slug: "rose-glow-blush-highlighter", sku: "SNG-COS-202",
      category: "cosmetics-face", images: ["/images/products/blush-palette.jpg"],
      price: 1250, compareAtPrice: 1650, shortDescription: "Blush, blush-pink and champagne glow in one compact.",
      description:
        "Three finely milled powders — a soft rose blush, a deeper peach and a champagne highlighter — in a cream compact with a gold rim. Buildable, blendable, no chalky finish.",
      sizes: ["One Size"], colors: [{ name: "Rose Glow", hex: "#e6a6a0" }],
      tags: ["makeup", "blush", "highlighter", "cosmetics"], section: "women", featured: false, newArrival: true, bestSeller: false, sold: 89,
    },
    {
      name: "Nine-Shade Neutral Eye Palette", slug: "nine-shade-neutral-eye-palette", sku: "SNG-COS-203",
      category: "cosmetics-eyes", images: ["/images/products/eyeshadow-palette.jpg"],
      price: 1950, compareAtPrice: 2500, shortDescription: "Nine earth tones, matte and shimmer.",
      description:
        "Every neutral you actually use: nine pressed shadows from pale sand to deep espresso, in alternating matte and finely milled shimmer. Talc-free, with a mirror in the lid.",
      sizes: ["One Size"], colors: [{ name: "Neutral", hex: "#a8876a" }],
      tags: ["makeup", "eyeshadow", "palette", "cosmetics"], section: "women", featured: true, newArrival: false, bestSeller: true, sold: 121,
    },
    {
      name: "Amber Oud Eau de Parfum", slug: "amber-oud-eau-de-parfum", sku: "SNG-COS-204",
      category: "cosmetics-fragrance", images: ["/images/products/perfume-bottle.jpg"],
      price: 3800, compareAtPrice: 4600, shortDescription: "Warm amber, oud and a whisper of vanilla.",
      description:
        "A 50 ml eau de parfum built on amber and oud, softened with vanilla and a little rose. Opens warm and stays close to the skin — an evening scent rather than a loud one.",
      sizes: ["50 ml"], colors: [{ name: "Amber", hex: "#b8813c" }],
      tags: ["fragrance", "perfume", "oud", "cosmetics"], section: "women", featured: true, newArrival: true, bestSeller: false, sold: 46,
    },

    /* ── Men's Fashion: watches and leather ── */
    {
      name: "Navy Dial Chronograph", slug: "navy-dial-chronograph", sku: "SNG-WAT-001",
      category: "mens-watches", images: ["/images/products/mens-watch-chrono.jpg"],
      price: 7500, compareAtPrice: 9200, shortDescription: "Steel chronograph with a deep navy dial.",
      description:
        "A 41 mm steel chronograph with a sunray navy dial, three counters and a solid link bracelet with a safety clasp. 5 ATM water resistance, mineral crystal, and quiet proportions that work with a shirt cuff or a t-shirt.",
      sizes: ["One Size"], colors: [{ name: "Steel / Navy", hex: "#22334d" }],
      tags: ["watch", "chronograph", "steel"], section: "men", featured: true, newArrival: true, bestSeller: true, sold: 63,
    },
    {
      name: "Leather Strap Dress Watch", slug: "leather-strap-dress-watch", sku: "SNG-WAT-002",
      category: "mens-watches", images: ["/images/products/mens-watch-leather.jpg"],
      price: 3950, compareAtPrice: 4900, shortDescription: "Slim rose-gold case on a tan leather strap.",
      description:
        "A 38 mm rose-gold case, cream dial and a tan leather strap with a quick-release pin, so you can swap it for a black one in seconds. Slim enough to disappear under a cuff.",
      sizes: ["One Size"], colors: [{ name: "Tan", hex: "#a9703f" }, { name: "Black", hex: "#232323" }],
      tags: ["watch", "dress", "leather"], section: "men", featured: false, newArrival: true, bestSeller: false, sold: 38,
    },
    {
      name: "Ribbed Wool Beanie", slug: "ribbed-wool-beanie", sku: "SNG-ACC-008",
      category: "accessories", images: ["/images/products/scarf-1.jpg"],
      price: 950, compareAtPrice: 1250, section: "both", shortDescription: "Fine rib wool beanie with a folded cuff.",
      description:
        "A compact ribbed beanie in lambswool. Folded cuff, snug fit, and a shade range that pairs with every coat in the collection.",
      sizes: ["One Size"], colors: [{ name: "Camel", hex: "#b8946a" }, { name: "Ink", hex: "#232323" }],
      tags: ["beanie", "cap", "accessory"], featured: false, newArrival: true, bestSeller: false, sold: 63,
    },
  ];

  for (const seed of productSeed) {
    const categoryId = categoryIds[seed.category];
    if (!categoryId) continue;
    const existing = await Product.find({ slug: seed.slug }).select("_id").lean<{ _id: mongoose.Types.ObjectId }[]>();
    if (existing.length) continue;

    const variants = seed.sizes.flatMap((size) =>
      seed.colors.map((color, ci) => ({
        sku: `${seed.sku}-${size}-${ci + 1}`,
        size,
        color: color.name,
        colorHex: color.hex,
        stock: 4 + ((size.length + ci * 3) % 12),
      })),
    );
    const stock = variants.reduce((sum, v) => sum + v.stock, 0);

    await Product.create({
      name: seed.name,
      slug: seed.slug,
      sku: seed.sku,
      section: ((seed as { section?: string }).section ?? "both") as "men" | "women" | "both",
      shortDescription: seed.shortDescription,
      description: seed.description,
      price: seed.price,
      compareAtPrice: seed.compareAtPrice ?? undefined,
      images: seed.images,
      category: categoryId,
      collections: [collectionIds["the-winter-edit"]!],
      tags: seed.tags,
      sizes: seed.sizes,
      colors: seed.colors,
      variants,
      stock,
      status: "published",
      isFeatured: seed.featured,
      isNewArrival: seed.newArrival,
      isBestSeller: seed.bestSeller,
      soldCount: seed.sold,
      ratingAverage: 4.6,
      ratingCount: Math.round(seed.sold / 3),
      metaTitle: `${seed.name} — SNIGDHO FASHION`,
      metaDescription: seed.shortDescription,
    });
  }
  console.log(`✔ ${productSeed.length} demo products`);

  /* ── Hero slides ── */
  await HeroSlide.deleteMany({});
  await HeroSlide.insertMany([
    {
      eyebrow: "Winter Collection 2026",
      heading: "Elegance\nin Every\nLayer",
      description:
        "Discover our curated selection of cozy sweaters, elegant coats,\nand timeless accessories. Perfect for the cooler seasons.",
      buttonText: "Shop Collection",
      buttonUrl: "/shop",
      desktopImage: "/images/hero-1.jpg",
      mobileImage: "/images/hero-1.jpg",
      align: "right",
      order: 1,
      isActive: true,
    },
    {
      eyebrow: "New Season",
      heading: "Wear the\nWarmth",
      description:
        "Soft knits and grounded neutrals, made for long mornings\nand slow winter evenings.",
      buttonText: "Explore Knitwear",
      buttonUrl: "/categories/sweaters",
      desktopImage: "/images/hero-2.jpg",
      mobileImage: "/images/hero-2.jpg",
      align: "right",
      order: 2,
      isActive: true,
    },
    {
      eyebrow: "Tailored Winter",
      heading: "Quiet\nLuxury",
      description:
        "Structured coats and refined outerwear in the season's\nmost considered fabrics.",
      buttonText: "Shop Coats",
      buttonUrl: "/categories/coats",
      desktopImage: "/images/hero-3.jpg",
      mobileImage: "/images/hero-3.jpg",
      align: "right",
      order: 3,
      isActive: true,
    },
  ]);
  console.log("✔ hero slides");

  /* ── Banner ── */
  await Banner.deleteMany({});
  await Banner.create({
    title: "The Winter Edit",
    subtitle: "Up to 25% off",
    description: "Selected coats and knitwear, priced for the season. Considered pieces that stay with you long after the cold.",
    image: "/images/banner-1.jpg",
    ctaLabel: "Shop the Sale",
    ctaUrl: "/sale",
    placement: "homepage_mid",
    order: 1,
    isActive: true,
  });
  console.log("✔ banner");

  /* ── Homepage sections ── */
  await HomepageSection.deleteMany({});
  await HomepageSection.insertMany([
    { type: "featured_categories", title: "Shop by Category", subtitle: "Browse", limit: 6, order: 1, isActive: true },
    { type: "new_arrivals", title: "New Arrivals", subtitle: "Just In", limit: 8, order: 2, isActive: true },
    { type: "banner", title: "Banner", subtitle: "", limit: 1, order: 3, isActive: true },
    { type: "best_sellers", title: "Best Sellers", subtitle: "Most Loved", limit: 8, order: 4, isActive: true },
    { type: "featured_collections", title: "Featured Collections", subtitle: "Curated", limit: 4, order: 5, isActive: true },
    { type: "special_offers", title: "Special Offers", subtitle: "Limited Time", limit: 4, order: 6, isActive: true },
    { type: "testimonials", title: "Loved by our customers", subtitle: "Kind Words", limit: 3, order: 7, isActive: true },
    { type: "newsletter", title: "Join the Snigdho Circle", subtitle: "Early access to new collections, private offers, and styling notes — delivered occasionally.", limit: 1, order: 8, isActive: true },
  ]);
  console.log("✔ homepage sections");

  /* ── Navigation ── */
  await NavItem.deleteMany({});
  await NavItem.insertMany([
    { label: "Home", url: "/", order: 1, isVisible: true, children: [] },
    { label: "Shop", url: "/shop", order: 2, isVisible: true, children: [
        { label: "All Products", url: "/shop" },
        { label: "New Arrivals", url: "/new-arrivals" },
        { label: "Best Sellers", url: "/best-sellers" },
        { label: "Sale", url: "/sale" },
      ] },
    {
      label: "Men's Fashion", url: "/men", order: 3, isVisible: true,
      children: [
        { label: "All of Men's Fashion", url: "/men" },
        { label: "Jackets", url: "/categories/jackets" },
        { label: "Shirts", url: "/categories/shirts" },
        { label: "Trousers", url: "/categories/trousers" },
        { label: "Men's Shoes", url: "/categories/mens-shoes" },
      ],
    },
    {
      label: "Women's Fashion", url: "/women", order: 4, isVisible: true,
      children: [
        { label: "All of Women's Fashion", url: "/women" },
        { label: "Coats", url: "/categories/coats" },
        { label: "Dresses", url: "/categories/dresses" },
        { label: "Knitwear", url: "/categories/sweaters" },
        { label: "Women's Shoes", url: "/categories/womens-shoes" },
        { label: "Accessories", url: "/categories/accessories" },
        { label: "Cosmetics", url: "/categories/womens-cosmetics" },
      ],
    },
    {
      label: "Collections", url: "/collections", order: 5, isVisible: true,
      children: [
        { label: "The Winter Edit", url: "/collections/the-winter-edit" },
        { label: "Quiet Neutrals", url: "/collections/quiet-neutrals" },
        { label: "Evening Layers", url: "/collections/evening-layers" },
        { label: "Sale", url: "/sale" },
      ],
    },
    { label: "About", url: "/about", order: 6, isVisible: true, children: [] },
    { label: "Contact", url: "/contact", order: 7, isVisible: true, children: [] },
  ]);
  console.log("✔ navigation");

  /* ── Footer ── */
  await Footer.findOneAndUpdate(
    { key: "footer" },
    {
      $set: {
        key: "footer",
        description:
          "Premium winter wear crafted for the modern wardrobe. Elegance in every layer, comfort in every stitch.",
        columns: [
          { title: "Shop", links: [
            { label: "All Products", url: "/shop" },
            { label: "New Arrivals", url: "/new-arrivals" },
            { label: "Best Sellers", url: "/best-sellers" },
            { label: "Sale", url: "/sale" },
          ] },
          { title: "Help", links: [
            { label: "Track Order", url: "/track-order" },
            { label: "Shipping Policy", url: "/shipping-policy" },
            { label: "Return & Refund", url: "/return-refund-policy" },
            { label: "FAQ", url: "/faq" },
          ] },
          { title: "Company", links: [
            { label: "About Us", url: "/about" },
            { label: "Contact", url: "/contact" },
            { label: "Privacy Policy", url: "/privacy-policy" },
            { label: "Terms & Conditions", url: "/terms-conditions" },
          ] },
        ],
        socials: [
          { platform: "facebook", url: "https://facebook.com/snigdho" },
          { platform: "instagram", url: "https://instagram.com/snigdho" },
        ],
        contact: {
          phone: "+880 1700 000000",
          email: "hello@snigdho.com",
          address: "House 12, Road 5, Gulshan 1, Dhaka 1212",
        },
        copyright: "© 2026 SNIGDHO FASHION. All rights reserved.",
        paymentNote: "Cash on Delivery · bKash · Visa / Mastercard (coming soon)",
        showNewsletter: true,
      },
    },
    { upsert: true },
  );
  console.log("✔ footer");

  /* ── Pages ── */
  const pageSeed = [
    {
      title: "About Us", slug: "about",
      content:
        "## Our story\n\nSnigdho Fashion began in Dhaka with a simple idea: winter clothing should feel as considered as it looks. We work with mills in Italy and Bangladesh to source wool, cashmere blends and heavyweight cottons that hold their shape and soften with time.\n\n## How we make\n\nEvery style is fit-tested on real bodies and produced in small runs. We keep our palette tight — ivory, oat, camel, ink — so each piece layers with the next.\n\n## Our promise\n\nFair production, honest pricing, and a 7-day exchange window on every order. If something is not right, we will make it right.",
      excerpt: "Considered winter wear, made in small runs.",
    },
    {
      title: "Contact Us", slug: "contact",
      content:
        "## Talk to us\n\nOur team is available Saturday to Thursday, 10:00 – 19:00 (GMT+6).\n\n- **Email:** hello@snigdho.com\n- **Phone / WhatsApp:** +880 1700 000000\n- **Studio:** House 12, Road 5, Gulshan 1, Dhaka 1212\n\nFor order-specific questions, please include your order number so we can help faster.",
      excerpt: "We are here Saturday to Thursday, 10:00 – 19:00.",
    },
    {
      title: "FAQ", slug: "faq",
      content:
        "## Orders\n\n**How do I place an order?**\nBrowse the shop, choose size and colour, add to bag and checkout. Cash on Delivery is available across Bangladesh.\n\n**Can I change my order?**\nYes — contact us within 2 hours of placing it and we will adjust before dispatch.\n\n## Delivery\n\n**How long does delivery take?**\n1–2 days inside Dhaka, 3–5 days outside Dhaka.\n\n**What are the charges?**\n৳70 inside Dhaka, ৳130 outside Dhaka. Free over ৳3,000.\n\n## Returns\n\n**What is your return policy?**\nUnworn items with tags can be returned within 7 days of delivery.",
      excerpt: "Answers to the questions we are asked most.",
    },
    {
      title: "Shipping Policy", slug: "shipping-policy",
      content:
        "## Delivery coverage\n\nWe deliver to all 64 districts of Bangladesh through our courier partners.\n\n## Charges\n\n- Inside Dhaka: ৳70\n- Outside Dhaka: ৳130\n- Free delivery on orders over ৳3,000\n\n## Timelines\n\n- Inside Dhaka: 1–2 working days\n- Outside Dhaka: 3–5 working days\n\nOrders placed after 16:00 are processed the next working day.",
      excerpt: "Delivery across all 64 districts of Bangladesh.",
    },
    {
      title: "Return & Refund Policy", slug: "return-refund-policy",
      content:
        "## 7-day exchange window\n\nUnworn, unwashed items with original tags may be exchanged within 7 days of delivery.\n\n## How to start a return\n\nEmail hello@snigdho.com with your order number and a photo of the item. We will arrange pickup inside Dhaka, or a courier drop-off outside Dhaka.\n\n## Refunds\n\nRefunds are issued to bKash or bank transfer within 3–5 working days after inspection. Delivery charges are non-refundable unless the item was faulty.",
      excerpt: "Exchange or refund within 7 days of delivery.",
    },
    {
      title: "Privacy Policy", slug: "privacy-policy",
      content:
        "## What we collect\n\nName, phone number, delivery address, and email (optional) — used solely to fulfil your order.\n\n## How we protect it\n\nData is stored in encrypted databases, passwords are hashed, and access is limited to staff who need it to process orders.\n\n## Your rights\n\nYou may request a copy or deletion of your data at any time by emailing hello@snigdho.com.",
      excerpt: "How we collect, use and protect your data.",
    },
    {
      title: "Terms & Conditions", slug: "terms-conditions",
      content:
        "## Agreement\n\nBy using this website you agree to these terms.\n\n## Pricing\n\nAll prices are in Bangladeshi Taka (৳) and include VAT where applicable. We reserve the right to correct pricing errors before dispatch.\n\n## Orders\n\nAn order is confirmed once our team verifies it by phone or SMS. We may cancel orders where stock is unavailable or payment cannot be verified.\n\n## Intellectual property\n\nAll content, imagery and branding on this site belong to Snigdho Fashion.",
      excerpt: "The terms that govern your use of this store.",
    },
  ];

  for (const page of pageSeed) {
    await Page.findOneAndUpdate(
      { slug: page.slug },
      { $set: { ...page, isPublished: true, showInFooter: true, metaTitle: `${page.title} — SNIGDHO FASHION` } },
      { upsert: true },
    );
  }
  console.log(`✔ ${pageSeed.length} CMS pages`);

  /* ── Coupons ── */
  await Coupon.findOneAndUpdate(
    { code: "WINTER15" },
    {
      $set: {
        code: "WINTER15", description: "15% off your order", type: "percentage", value: 15,
        minOrderAmount: 2000, maxDiscount: 1500, perCustomerLimit: 2, appliesTo: "all",
        isActive: true, usageLimit: 500,
      },
    },
    { upsert: true },
  );
  await Coupon.findOneAndUpdate(
    { code: "FLAT300" },
    {
      $set: {
        code: "FLAT300", description: "৳300 off orders over ৳4,000", type: "fixed", value: 300,
        minOrderAmount: 4000, perCustomerLimit: 1, appliesTo: "all", isActive: true, usageLimit: 200,
      },
    },
    { upsert: true },
  );
  console.log("✔ coupons");

  /* ── Testimonials ── */
  await Testimonial.deleteMany({});
  await Testimonial.insertMany([
    { name: "Nusrat Jahan", location: "Gulshan, Dhaka", quote: "The wool overcoat is the best thing in my wardrobe. The fit is exactly as described and the fabric feels genuinely premium.", rating: 5, order: 1, isActive: true },
    { name: "Farhan Ahmed", location: "Chattogram", quote: "Ordered the cable knit on Tuesday and had it by Thursday. Beautifully packed, and the knit is heavy in the best way.", rating: 5, order: 2, isActive: true },
    { name: "Sadia Islam", location: "Banani, Dhaka", quote: "Cash on delivery made it effortless. I exchanged the size once — support replied within an hour and arranged pickup.", rating: 5, order: 3, isActive: true },
  ]);
  console.log("✔ testimonials");

  await ProductModel.syncIndexes().catch(() => undefined);
  await mongoose.disconnect();
  console.log("\n✅ Seed complete.");
  console.log(`   Admin:    ${ADMIN_EMAIL}${ADMIN_PASSWORD ? " (password from INITIAL_ADMIN_PASSWORD)" : ""}`);
  console.log("   Customer: customer@snigdho.com / Customer@2026");
}

main().catch(async (error) => {
  console.error("✖ Seed failed:", error);
  await mongoose.disconnect().catch(() => undefined);
  process.exit(1);
});
