/**
 * One-off loader for the accessories / cosmetics catalogue added on 27 Nov 2026.
 *   npx tsx scripts/_addaccessories.ts
 *
 * Reuses the exact shape the seed script produces (parent-aware categories, colour × size
 * variants with real stock, collection assignment) so nothing here is a special case.
 * Idempotent: a slug that already exists is skipped.
 */
import { config } from "dotenv";
import mongoose from "mongoose";

config({ path: ".env.local" });
config();

async function main() {
  const { Category, Collection, Product } = await import("../src/models");
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is missing (.env.local)");
  await mongoose.connect(uri);

  const tree: { name: string; slug: string; section: "men" | "women" | "both"; parent?: string; image: string; description: string; order: number }[] = [
    { name: "Accessories", slug: "accessories", section: "both", image: "/images/products/scarf-1.jpg", description: "Scarves, caps and finishing touches.", order: 40 },
    { name: "Cosmetics", slug: "womens-cosmetics", section: "women", image: "/images/products/lipstick-set.jpg", description: "Lip, cheek, eye and fragrance — the finishing touches.", order: 41 },
    { name: "Watches", slug: "mens-watches", section: "men", parent: "accessories", image: "/images/products/mens-watch-chrono.jpg", description: "Steel chronographs and leather-strap dress watches.", order: 42 },
    { name: "Belts & Wallets", slug: "mens-belts-wallets", section: "men", parent: "accessories", image: "/images/products/scarf-1.jpg", description: "Full-grain leather, made to age well.", order: 43 },
    { name: "Watches", slug: "womens-watches", section: "women", parent: "accessories", image: "/images/products/womens-watch-rose.jpg", description: "Mesh bands, mother-of-pearl dials.", order: 44 },
    { name: "Sunglasses", slug: "womens-sunglasses", section: "women", parent: "accessories", image: "/images/products/womens-sunglasses-tortoise.jpg", description: "Cat-eye and oversized frames with UV400 lenses.", order: 45 },
    { name: "Lips", slug: "cosmetics-lips", section: "women", parent: "womens-cosmetics", image: "/images/products/lipstick-set.jpg", description: "Matte, satin and gloss.", order: 46 },
    { name: "Face", slug: "cosmetics-face", section: "women", parent: "womens-cosmetics", image: "/images/products/blush-palette.jpg", description: "Blush, highlighter and palettes.", order: 47 },
    { name: "Eyes", slug: "cosmetics-eyes", section: "women", parent: "womens-cosmetics", image: "/images/products/eyeshadow-palette.jpg", description: "Neutral palettes for every day.", order: 48 },
    { name: "Fragrance", slug: "cosmetics-fragrance", section: "women", parent: "womens-cosmetics", image: "/images/products/perfume-bottle.jpg", description: "Eau de parfum, softly layered.", order: 49 },
  ];

  const ids: Record<string, mongoose.Types.ObjectId> = {};
  // Parents first, then children — the same order the seed script uses.
  for (const node of [...tree.filter((t) => !t.parent), ...tree.filter((t) => t.parent)]) {
    if (node.slug === "accessories") {
      // Keep the existing shared Accessories category; only make sure it stays visible.
      const existing = await Category.findOne({ slug: node.slug });
      if (existing) {
        ids[node.slug] = existing._id as mongoose.Types.ObjectId;
        continue;
      }
    }
    const doc = await Category.findOneAndUpdate(
      { slug: node.slug },
      {
        $set: {
          name: node.name,
          slug: node.slug,
          section: node.section,
          parent: node.parent ? ids[node.parent] ?? null : null,
          image: node.image,
          description: node.description,
          order: node.order,
          isActive: true,
          showInNav: true,
        },
      },
      { upsert: true, new: true },
    );
    ids[node.slug] = doc._id as mongoose.Types.ObjectId;
  }
  console.log(`✔ ${tree.length} accessory/cosmetic categories`);

  const winter = await Collection.findOne({ slug: "the-winter-edit" });
  const neutrals = await Collection.findOne({ slug: "quiet-neutrals" }).then((c) => c ?? winter);
  const evening = await Collection.findOne({ slug: "evening-layers" }).then((c) => c ?? winter);

  type Seed = {
    name: string; slug: string; sku: string; category: string; images: string[];
    price: number; compareAtPrice?: number; shortDescription: string; description: string;
    sizes: string[]; colors: { name: string; hex: string }[]; tags: string[];
    section: "men" | "women"; featured: boolean; newArrival: boolean; bestSeller: boolean; sold: number;
    collection?: "winter" | "neutrals" | "evening";
  };

  const seeds: Seed[] = [
    {
      name: "Rose Mesh Watch", slug: "rose-mesh-watch", sku: "SNG-WAT-101", category: "womens-watches",
      images: ["/images/products/womens-watch-rose.jpg"], price: 4200, compareAtPrice: 5400,
      shortDescription: "Rose-gold mesh with a mother-of-pearl dial.",
      description: "A 32 mm rose-gold case on a fine Milanese mesh band, with a mother-of-pearl dial that catches light the way linen does at dusk. Sapphire-coated glass, 3 ATM water resistance and a fold-over clasp that sits flat on the wrist.",
      sizes: ["One Size"], colors: [{ name: "Rose Gold", hex: "#c9a08a" }], tags: ["watch", "mesh", "accessory"],
      section: "women", featured: true, newArrival: true, bestSeller: false, sold: 41, collection: "neutrals",
    },
    {
      name: "Ivory Leather Strap Watch", slug: "ivory-leather-strap-watch", sku: "SNG-WAT-102", category: "womens-watches",
      images: ["/images/products/womens-watch-ivory.jpg"], price: 2900, compareAtPrice: 3600,
      shortDescription: "Slim ivory leather strap, brushed steel case.",
      description: "Minimal by design: a 30 mm brushed-steel case, a clean white dial with applied indices, and a slim ivory leather strap that softens with wear. Japanese quartz movement, 3 ATM.",
      sizes: ["One Size"], colors: [{ name: "Ivory", hex: "#efe6d9" }, { name: "Tan", hex: "#b98a5e" }], tags: ["watch", "minimal", "accessory"],
      section: "women", featured: false, newArrival: true, bestSeller: false, sold: 27, collection: "neutrals",
    },
    {
      name: "Tortoise Cat-Eye Sunglasses", slug: "tortoise-cat-eye-sunglasses", sku: "SNG-SUN-101", category: "womens-sunglasses",
      images: ["/images/products/womens-sunglasses-tortoise.jpg"], price: 1650, compareAtPrice: 2200,
      shortDescription: "Gradient lenses in a warm tortoise frame.",
      description: "A gently lifted cat-eye in hand-polished tortoise acetate, with gradient brown lenses and UV400 protection. Light enough to forget you are wearing them, structured enough to hold their shape.",
      sizes: ["One Size"], colors: [{ name: "Tortoise", hex: "#8a5a2b" }], tags: ["sunglasses", "cat-eye", "accessory"],
      section: "women", featured: true, newArrival: true, bestSeller: false, sold: 58, collection: "neutrals",
    },
    {
      name: "Black Oversized Sunglasses", slug: "black-oversized-sunglasses", sku: "SNG-SUN-102", category: "womens-sunglasses",
      images: ["/images/products/womens-sunglasses-black.jpg"], price: 1850, compareAtPrice: 2400,
      shortDescription: "Square black frames, grey UV400 lenses.",
      description: "Oversized square acetate frames in deep black with smoke-grey lenses. Comes with a hard case and a microfibre pouch — the pair that lives in your bag all summer.",
      sizes: ["One Size"], colors: [{ name: "Black", hex: "#1c1a18" }], tags: ["sunglasses", "oversized", "accessory"],
      section: "women", featured: false, newArrival: false, bestSeller: true, sold: 72, collection: "evening",
    },
    {
      name: "Velvet Matte Lip Trio", slug: "velvet-matte-lip-trio", sku: "SNG-COS-201", category: "cosmetics-lips",
      images: ["/images/products/lipstick-set.jpg"], price: 1450, compareAtPrice: 1900,
      shortDescription: "Three matte shades — brick, rose and nude.",
      description: "A trio of weightless matte lipsticks in brick red, dusty rose and warm nude. Eight-hour colour that does not dry the lips, in slim gold cases that are easy to carry.",
      sizes: ["One Size"], colors: [{ name: "Trio Set", hex: "#8a2b2b" }], tags: ["makeup", "lipstick", "cosmetics"],
      section: "women", featured: true, newArrival: true, bestSeller: true, sold: 164, collection: "evening",
    },
    {
      name: "Rose Glow Blush & Highlighter", slug: "rose-glow-blush-highlighter", sku: "SNG-COS-202", category: "cosmetics-face",
      images: ["/images/products/blush-palette.jpg"], price: 1250, compareAtPrice: 1650,
      shortDescription: "Blush, blush-pink and champagne glow in one compact.",
      description: "Three finely milled powders — a soft rose blush, a deeper peach and a champagne highlighter — in a cream compact with a gold rim. Buildable, blendable, no chalky finish.",
      sizes: ["One Size"], colors: [{ name: "Rose Glow", hex: "#e6a6a0" }], tags: ["makeup", "blush", "highlighter", "cosmetics"],
      section: "women", featured: false, newArrival: true, bestSeller: false, sold: 89, collection: "neutrals",
    },
    {
      name: "Nine-Shade Neutral Eye Palette", slug: "nine-shade-neutral-eye-palette", sku: "SNG-COS-203", category: "cosmetics-eyes",
      images: ["/images/products/eyeshadow-palette.jpg"], price: 1950, compareAtPrice: 2500,
      shortDescription: "Nine earth tones, matte and shimmer.",
      description: "Every neutral you actually use: nine pressed shadows from pale sand to deep espresso, in alternating matte and finely milled shimmer. Talc-free, with a mirror in the lid.",
      sizes: ["One Size"], colors: [{ name: "Neutral", hex: "#a8876a" }], tags: ["makeup", "eyeshadow", "palette", "cosmetics"],
      section: "women", featured: true, newArrival: false, bestSeller: true, sold: 121, collection: "evening",
    },
    {
      name: "Amber Oud Eau de Parfum", slug: "amber-oud-eau-de-parfum", sku: "SNG-COS-204", category: "cosmetics-fragrance",
      images: ["/images/products/perfume-bottle.jpg"], price: 3800, compareAtPrice: 4600,
      shortDescription: "Warm amber, oud and a whisper of vanilla.",
      description: "A 50 ml eau de parfum built on amber and oud, softened with vanilla and a little rose. Opens warm and stays close to the skin — an evening scent rather than a loud one.",
      sizes: ["50 ml"], colors: [{ name: "Amber", hex: "#b8813c" }], tags: ["fragrance", "perfume", "oud", "cosmetics"],
      section: "women", featured: true, newArrival: true, bestSeller: false, sold: 46, collection: "evening",
    },
    {
      name: "Navy Dial Chronograph", slug: "navy-dial-chronograph", sku: "SNG-WAT-001", category: "mens-watches",
      images: ["/images/products/mens-watch-chrono.jpg"], price: 7500, compareAtPrice: 9200,
      shortDescription: "Steel chronograph with a deep navy dial.",
      description: "A 41 mm steel chronograph with a sunray navy dial, three counters and a solid link bracelet with a safety clasp. 5 ATM water resistance, mineral crystal, and quiet proportions that work with a shirt cuff or a t-shirt.",
      sizes: ["One Size"], colors: [{ name: "Steel / Navy", hex: "#22334d" }], tags: ["watch", "chronograph", "steel"],
      section: "men", featured: true, newArrival: true, bestSeller: true, sold: 63, collection: "evening",
    },
    {
      name: "Leather Strap Dress Watch", slug: "leather-strap-dress-watch", sku: "SNG-WAT-002", category: "mens-watches",
      images: ["/images/products/mens-watch-leather.jpg"], price: 3950, compareAtPrice: 4900,
      shortDescription: "Slim rose-gold case on a tan leather strap.",
      description: "A 38 mm rose-gold case, cream dial and a tan leather strap with a quick-release pin, so you can swap it for a black one in seconds. Slim enough to disappear under a cuff.",
      sizes: ["One Size"], colors: [{ name: "Tan", hex: "#a9703f" }, { name: "Black", hex: "#232323" }], tags: ["watch", "dress", "leather"],
      section: "men", featured: false, newArrival: true, bestSeller: false, sold: 38, collection: "neutrals",
    },
  ];

  let created = 0;
  for (const seed of seeds) {
    const categoryId = ids[seed.category];
    if (!categoryId) {
      console.warn(`! category missing for ${seed.slug}`);
      continue;
    }
    if (await Product.exists({ slug: seed.slug })) {
      console.log(`· ${seed.slug} already exists`);
      continue;
    }

    // One variant per size × colour; stock is real per variant so a size can sell out on its own.
    const variants = seed.sizes.flatMap((size, si) =>
      seed.colors.map((color, ci) => ({
        sku: `${seed.sku}-${size.replace(/\s+/g, "")}-${ci + 1}`,
        size,
        color: color.name,
        colorHex: color.hex,
        stock: 4 + ((si * 3 + ci * 5) % 12),
      })),
    );
    const stock = variants.reduce((sum, v) => sum + v.stock, 0);
    const collection = seed.collection === "winter" ? winter : seed.collection === "neutrals" ? neutrals : evening;

    await Product.create({
      name: seed.name,
      slug: seed.slug,
      sku: seed.sku,
      section: seed.section,
      shortDescription: seed.shortDescription,
      description: seed.description,
      price: seed.price,
      compareAtPrice: seed.compareAtPrice,
      images: seed.images,
      category: categoryId,
      subcategory: null,
      categories: [categoryId],
      subcategories: [],
      collections: collection ? [collection._id] : [],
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
      ratingAverage: 4.5,
      ratingCount: Math.round(seed.sold / 3),
      metaTitle: `${seed.name} — SNIGDHO FASHION`,
      metaDescription: seed.shortDescription,
    });
    created += 1;
    console.log(`✔ ${seed.name} (${seed.sku}) → ${seed.category}`);
  }

  console.log(`\nDone: ${created} new products, ${tree.length} categories checked.`);
  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
