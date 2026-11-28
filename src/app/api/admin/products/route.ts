import { connectDB } from "@/lib/db/connect";
import { getSiteSettings } from "@/services/settings";
import { Product } from "@/models";
import { getCurrentAdmin } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { productSchema } from "@/lib/validations";
import { fail, ok, parseBody, guard } from "@/lib/api";
import { logActivity } from "@/lib/auth/activity";
import { revalidatePath } from "next/cache";
import type { FilterQuery } from "mongoose";
import type { IProduct } from "@/models";

/** GET /api/admin/products — paginated, searchable product list. */
export const GET = guard(async (request: Request) => {
  const admin = await getCurrentAdmin();
  if (!admin) return fail("You need to sign in.", 401);
  if (!hasPermission(admin.role, "products:read")) return fail("You do not have permission.", 403);

  await connectDB();
  const url = new URL(request.url);
  const page = Math.max(1, Number(url.searchParams.get("page") ?? 1));
  const limit = Math.min(100, Math.max(1, Number(url.searchParams.get("limit") ?? 20)));
  const q = url.searchParams.get("q")?.trim();
  const status = url.searchParams.get("status");
  const category = url.searchParams.get("category");
  const stock = url.searchParams.get("stock");

  const filter: FilterQuery<IProduct> = {};
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ name: rx }, { sku: rx }, { tags: rx }];
  }
  if (status === "draft" || status === "published") filter.status = status;
  if (category) filter.category = category;
  // ?stock=low powers the dashboard low-inventory shortcut; threshold comes from settings.
  if (stock === "low") {
    const settings = await getSiteSettings();
    filter.stock = { $lte: settings.store.lowStockThreshold };
  }

  const [items, total] = await Promise.all([
    Product.find(filter)
      .populate("category", "name slug")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  return ok({ items, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) });
});

function computeStock(variants: { stock?: number }[]): number {
  return variants.reduce((sum, variant) => sum + (Number(variant.stock) || 0), 0);
}

/** POST /api/admin/products — create a product. */
export const POST = guard(async (request: Request) => {
  const admin = await getCurrentAdmin();
  if (!admin) return fail("You need to sign in.", 401);
  if (!hasPermission(admin.role, "products:write")) return fail("You do not have permission.", 403);

  const payload = await parseBody(request, productSchema);
  await connectDB();

  const duplicate = await Product.exists({
    $or: [{ slug: payload.slug }, { sku: payload.sku.toUpperCase() }],
  });
  if (duplicate) return fail("A product with that slug or SKU already exists.", 409);

  const variants = payload.variants ?? [];
  const sizes = payload.sizes ?? [];
  const normalized = {
    ...payload,
    variants,
    sizes: sizes.length ? sizes : [...new Set(variants.map((variant) => variant.size))],
  };

  const product = await Product.create({
    ...normalized,
    shortDescription: payload.shortDescription || undefined,
    compareAtPrice: payload.compareAtPrice || undefined,
    costPrice: payload.costPrice || undefined,
    weight: payload.weight || undefined,
    returnPolicy: payload.returnPolicy || undefined,
    subcategory: payload.subcategory || null,
    stock: computeStock(variants),
  });

  await logActivity({
    actor: admin, action: "product.create", entity: "Product",
    entityId: String(product._id), details: product.name,
  });
  revalidatePath("/");
  revalidatePath("/shop");
  revalidatePath(`/product/${product.slug}`);
  return ok({ id: String(product._id), slug: product.slug }, { status: 201 });
});
