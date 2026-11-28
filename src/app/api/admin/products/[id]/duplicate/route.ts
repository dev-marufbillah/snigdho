import { connectDB } from "@/lib/db/connect";
import { Product, type IProduct } from "@/models";
import { getCurrentAdmin } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { fail, ok, guard } from "@/lib/api";
import { logActivity } from "@/lib/auth/activity";
import { revalidatePath } from "next/cache";

type Params = { params: Promise<{ id: string }> };

export const POST = guard(async (_request: Request, context: Params) => {
  const admin = await getCurrentAdmin();
  if (!admin) return fail("You need to sign in.", 401);
  if (!hasPermission(admin.role, "products:write")) return fail("You do not have permission.", 403);

  await connectDB();
  const { id } = await context.params;
  const source = await Product.findById(id).lean<IProduct>();
  if (!source) return fail("Product not found.", 404);

  const suffix = Date.now().toString().slice(-5);
  const clone = await Product.create({
    ...source,
    _id: undefined,
    name: `${source.name} (Copy)`,
    slug: `${source.slug}-copy-${suffix}`,
    sku: `${source.sku}-C${suffix}`,
    status: "draft",
    isFeatured: false,
    isNewArrival: false,
    isBestSeller: false,
    soldCount: 0,
    ratingAverage: 0,
    ratingCount: 0,
    variants: source.variants.map((v) => ({
      sku: `${v.sku}-C${suffix}`,
      size: v.size,
      color: v.color,
      colorHex: v.colorHex,
      stock: v.stock,
      price: v.price,
      compareAtPrice: v.compareAtPrice,
    })),
  });

  await logActivity({
    actor: admin, action: "product.duplicate", entity: "Product",
    entityId: String(clone._id), details: `Duplicated from ${source.name}`,
  });
  revalidatePath("/admin/products");
  return ok({ id: String(clone._id), slug: clone.slug }, { status: 201 });
});
