import { connectDB } from "@/lib/db/connect";
import { Category, Collection, Product } from "@/models";
import { getCurrentAdmin } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { productSchema } from "@/lib/validations";
import { fail, ok, guard } from "@/lib/api";
import { logActivity } from "@/lib/auth/activity";
import { csvToObjects, parseCsv, toCsv } from "@/lib/csv";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { IProduct } from "@/models";

/** The columns the importer understands. Anything else is ignored (and reported). */
export const CSV_COLUMNS = [
  "name",
  "slug",
  "sku",
  "category",
  "subcategory",
  "collections",
  "price",
  "compare_at_price",
  "cost_price",
  "description",
  "short_description",
  "images",
  "sizes",
  "colors",
  "stock",
  "tags",
  "weight",
  "status",
  "is_featured",
  "is_new_arrival",
  "is_best_seller",
  "low_stock_threshold",
  "meta_title",
  "meta_description",
] as const;

const MAX_ROWS = 500;
const MAX_BYTES = 2 * 1024 * 1024;

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function splitList(value: string): string[] {
  return value
    .split(/[|;]/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function truthy(value: string): boolean {
  return ["1", "true", "yes", "y", "ha", "হ্যাঁ"].includes(value.trim().toLowerCase());
}

/** "Black:#111111, Ivory" → [{name:"Black",hex:"#111111"}, ...] */
function parseColors(value: string): { name: string; hex: string }[] {
  return splitList(value).map((entry) => {
    const [name, hex] = entry.split(":").map((part) => part.trim());
    return { name, hex: hex || "#000000" };
  });
}

type RowResult =
  | { row: number; ok: true; name: string; slug: string; sku: string; updated: boolean }
  | { row: number; ok: false; errors: string[] };

/**
 * POST /api/admin/products/import — bulk create/update products from a CSV body.
 * Query: ?dryRun=1 validates without writing. Body: raw CSV text (text/csv) or
 * multipart/form-data with a `file` field.
 */
export const POST = guard(async (request: Request) => {
  const admin = await getCurrentAdmin();
  if (!admin) return fail("You need to sign in.", 401);
  if (!hasPermission(admin.role, "products:write")) return fail("You do not have permission.", 403);

  const url = new URL(request.url);
  const dryRun = url.searchParams.get("dryRun") === "1";

  let text = "";
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("multipart/form-data")) {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return fail("Attach a CSV file in the `file` field.", 400);
    if (file.size > MAX_BYTES) return fail("That file is larger than 2 MB. Split it into batches.", 413);
    text = await file.text();
  } else {
    text = await request.text();
    if (text.length > MAX_BYTES) return fail("That file is larger than 2 MB. Split it into batches.", 413);
  }

  if (!text.trim()) return fail("The CSV is empty.", 400);

  const { headers, records } = csvToObjects(parseCsv(text));
  if (records.length === 0) return fail("No data rows found — the first line must be the header row.", 400);
  if (records.length > MAX_ROWS) return fail(`Too many rows (${records.length}). Import at most ${MAX_ROWS} at a time.`, 413);

  await connectDB();

  const [categories, collections, existing] = await Promise.all([
    Category.find({}).select("name slug").lean<{ _id: unknown; name: string; slug: string }[]>(),
    Collection.find({}).select("name slug").lean<{ _id: unknown; name: string; slug: string }[]>(),
    Product.find({}).select("slug sku").lean<{ slug: string; sku: string }[]>(),
  ]);

  const categoryByKey = new Map<string, unknown>();
  for (const category of categories) {
    categoryByKey.set(category.slug.toLowerCase(), category._id);
    categoryByKey.set(category.name.toLowerCase(), category._id);
  }
  const collectionByKey = new Map<string, unknown>();
  for (const collection of collections) {
    collectionByKey.set(collection.slug.toLowerCase(), collection._id);
    collectionByKey.set(collection.name.toLowerCase(), collection._id);
  }

  const takenSlugs = new Set(existing.map((p) => p.slug.toLowerCase()));
  const takenSkus = new Set(existing.map((p) => p.sku.toUpperCase()));

  const results: RowResult[] = [];
  const toCreate: Record<string, unknown>[] = [];
  const toUpdate: { slug: string; payload: Record<string, unknown> }[] = [];

  records.forEach((record, index) => {
    const rowNumber = index + 2; // +1 header, +1 to be 1-based
    const errors: string[] = [];

    const name = record.name ?? "";
    if (name.trim().length < 2) errors.push("name is required (min 2 characters)");

    const slug = (record.slug || slugify(name)).toLowerCase();
    if (!slug) errors.push("slug could not be derived — add a `slug` column value");
    if (slug && !/^[a-z0-9-]+$/.test(slug)) errors.push(`slug "${slug}" must be lowercase letters, numbers and dashes`);

    const categoryId = categoryByKey.get((record.category ?? "").toLowerCase().trim());
    if (!record.category) errors.push("category is required");
    else if (!categoryId) errors.push(`category "${record.category}" not found — create it under Admin → Categories first`);

    let subcategoryId: unknown = null;
    if (record.subcategory) {
      const found = categoryByKey.get(record.subcategory.toLowerCase().trim());
      if (!found) errors.push(`subcategory "${record.subcategory}" not found`);
      else subcategoryId = found;
    }

    const collectionIds: unknown[] = [];
    if (record.collections) {
      for (const key of splitList(record.collections)) {
        const found = collectionByKey.get(key.toLowerCase());
        if (!found) errors.push(`collection "${key}" not found`);
        else collectionIds.push(found);
      }
    }

    const images = splitList(record.images ?? "");
    if (images.length === 0) errors.push("images is required — paste at least one image URL (separate several with |)");

    const price = Number(record.price);
    if (!Number.isFinite(price) || price < 0) errors.push("price must be a number");

    const description = record.description ?? "";
    if (description.trim().length < 10) errors.push("description is required (min 10 characters)");

    const sizes = splitList(record.sizes ?? "").map((s) => s.toUpperCase());
    const colors = parseColors(record.colors ?? "");
    const stockTotal = Number(record.stock || 0);
    if (record.stock && (!Number.isFinite(stockTotal) || stockTotal < 0)) errors.push("stock must be a number ≥ 0");

    // Build one variant per size × colour, splitting stock as evenly as possible.
    const variants: { sku: string; size: string; color: string; colorHex?: string; stock: number }[] = [];
    if (sizes.length > 0 && colors.length > 0) {
      const combos = sizes.length * colors.length;
      const baseStock = Math.floor((Number.isFinite(stockTotal) ? stockTotal : 0) / combos);
      let remainder = (Number.isFinite(stockTotal) ? stockTotal : 0) - baseStock * combos;
      for (const size of sizes) {
        for (const color of colors) {
          const extra = remainder > 0 ? 1 : 0;
          if (remainder > 0) remainder -= 1;
          variants.push({
            sku: `${slug}-${size}-${slugify(color.name).toUpperCase()}`.toUpperCase(),
            size,
            color: color.name,
            colorHex: color.hex,
            stock: baseStock + extra,
          });
        }
      }
    }

    const sku = (record.sku || slug).toUpperCase();

    const payload = {
      name: name.trim(),
      slug,
      sku,
      shortDescription: record.short_description || undefined,
      description,
      price,
      compareAtPrice: record.compare_at_price ? Number(record.compare_at_price) : undefined,
      costPrice: record.cost_price ? Number(record.cost_price) : undefined,
      images,
      // Zod validates ObjectId strings, so cast at the boundary; Mongoose casts back.
      category: String(categoryId),
      subcategory: subcategoryId ? String(subcategoryId) : undefined,
      collections: collectionIds.map(String),
      tags: splitList(record.tags ?? ""),
      sizes: sizes.length ? sizes : [...new Set(variants.map((v) => v.size))],
      colors,
      variants,
      lowStockThreshold: record.low_stock_threshold ? Number(record.low_stock_threshold) : 5,
      weight: record.weight ? Number(record.weight) : undefined,
      status: record.status === "published" ? ("published" as const) : ("draft" as const),
      isFeatured: truthy(record.is_featured ?? ""),
      isNewArrival: truthy(record.is_new_arrival ?? ""),
      isBestSeller: truthy(record.is_best_seller ?? ""),
      returnPolicy: "",
      metaTitle: record.meta_title || undefined,
      metaDescription: record.meta_description || undefined,
    };

    if (errors.length === 0) {
      const parsed = productSchema.safeParse(payload);
      if (!parsed.success) {
        parsed.error.issues.forEach((issue) => errors.push(`${issue.path.join(".") || "row"}: ${issue.message}`));
      }
    }

    if (errors.length > 0) {
      results.push({ row: rowNumber, ok: false, errors });
      return;
    }

    const isExisting = takenSlugs.has(slug);
    if (isExisting) {
      toUpdate.push({ slug, payload });
    } else {
      toCreate.push({ ...payload, stock: variants.reduce((sum, v) => sum + v.stock, 0) });
      takenSlugs.add(slug);
      takenSkus.add(sku);
    }
    results.push({ row: rowNumber, ok: true, name: payload.name, slug, sku, updated: isExisting });
  });

  if (!dryRun) {
    if (toCreate.length > 0) {
      await Product.insertMany(toCreate, { ordered: false });
    }
    for (const update of toUpdate) {
      const variants = (update.payload.variants ?? []) as { stock?: number }[];
      await Product.updateOne(
        { slug: update.slug },
        { $set: { ...update.payload, stock: variants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0) } },
      );
    }
    if (toCreate.length > 0 || toUpdate.length > 0) {
      await logActivity({
        actor: admin,
        action: "product.import",
        entity: "Product",
        entityId: "bulk",
        details: `${toCreate.length} created, ${toUpdate.length} updated via CSV`,
      });
      revalidatePath("/");
      revalidatePath("/shop");
      for (const row of results) if (row.ok) revalidatePath(`/product/${row.slug}`);
    }
  }

  const failed = results.filter((r) => !r.ok).length;
  return ok({
    dryRun,
    total: records.length,
    created: dryRun ? toCreate.length : toCreate.length,
    updated: toUpdate.length,
    failed,
    ignoredColumns: headers.filter((h) => !(CSV_COLUMNS as readonly string[]).includes(h)),
    results,
  });
});

/** GET /api/admin/products/import — download the blank CSV template. */
export const GET = guard(async () => {
  const admin = await getCurrentAdmin();
  if (!admin) return fail("You need to sign in.", 401);
  if (!hasPermission(admin.role, "products:read")) return fail("You do not have permission.", 403);

  const sample = [
    "Silk Panjabi",
    "silk-panjabi-ivory",
    "SNG-PANJABI-001",
    "panjabi",
    "",
    "eid-edit|new-arrivals",
    "4850",
    "6200",
    "2600",
    "Hand-finished ivory silk panjabi with a mandarin collar and mother-of-pearl buttons. Relaxed through the body, cut for Bangladesh summers.",
    "Hand-finished ivory silk, mother-of-pearl buttons.",
    "https://res.cloudinary.com/s6gf4zkf/image/upload/snigdho/panjabi-front.jpg|https://res.cloudinary.com/s6gf4zkf/image/upload/snigdho/panjabi-back.jpg",
    "S|M|L|XL",
    "Ivory:#F2EBDD|Midnight:#1B1B1D",
    "40",
    "panjabi|eid|silk",
    "0.6",
    "published",
    "no",
    "yes",
    "no",
    "5",
    "Ivory Silk Panjabi | SNIGDHO",
    "Hand-finished ivory silk panjabi, made for Eid.",
  ];

  const body = toCsv([...CSV_COLUMNS], [sample]);
  return new Response(body, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="snigdho-product-template.csv"',
      "cache-control": "no-store",
    },
  });
});

export const dynamic = "force-dynamic";

/** Keeps the type import meaningful for TS when the route is tree-shaken. */
export type ImportedProduct = IProduct & z.infer<typeof productSchema>;
