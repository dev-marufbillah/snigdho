import { connectDB } from "@/lib/db/connect";
import { Product, type IProduct } from "@/models";
import { getCurrentAdmin } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { productSchema } from "@/lib/validations";
import { fail, ok, parseBody } from "@/lib/api";
import { logActivity } from "@/lib/auth/activity";
import { revalidatePath } from "next/cache";

type Params = { params: Promise<{ id: string }> };

async function guard(action: "read" | "write") {
  const admin = await getCurrentAdmin();
  if (!admin) return { error: fail("You need to sign in.", 401) };
  const permission = action === "read" ? "products:read" : "products:write";
  if (!hasPermission(admin.role, permission)) return { error: fail("You do not have permission.", 403) };
  return { admin };
}

export async function GET(_request: Request, context: Params) {
  const check = await guard("read");
  if (check.error) return check.error;
  await connectDB();
  const { id } = await context.params;
  const product = await Product.findById(id).lean();
  if (!product) return fail("Product not found.", 404);
  return ok(product);
}

export async function PATCH(request: Request, context: Params) {
  const check = await guard("write");
  if (check.error) return check.error;

  const payload = await parseBody(request, productSchema.partial());
  await connectDB();
  const { id } = await context.params;

  const existing = await Product.findById(id);
  if (!existing) return fail("Product not found.", 404);

  if (payload.slug || payload.sku) {
    const clash = await Product.exists({
      _id: { $ne: id },
      $or: [
        ...(payload.slug ? [{ slug: payload.slug }] : []),
        ...(payload.sku ? [{ sku: payload.sku.toUpperCase() }] : []),
      ],
    });
    if (clash) return fail("Another product already uses that slug or SKU.", 409);
  }

  const update: Record<string, unknown> = { ...payload };
  if (payload.variants) {
    update.stock = payload.variants.reduce((sum, variant) => sum + (Number(variant.stock) || 0), 0);
    if (!payload.sizes?.length) {
      update.sizes = [...new Set(payload.variants.map((v) => v.size))];
    }
  }
  if (payload.shortDescription === "") update.shortDescription = undefined;
  if (payload.compareAtPrice === null) update.compareAtPrice = undefined;
  if (payload.subcategory === "") update.subcategory = null;

  const updated = await Product.findByIdAndUpdate(id, { $set: update }, { new: true, runValidators: true }).lean<IProduct>();
  if (!updated) return fail("Product not found.", 404);

  await logActivity({
    actor: check.admin!, action: "product.update", entity: "Product",
    entityId: id, details: updated.name,
  });
  revalidatePath("/");
  revalidatePath("/shop");
  revalidatePath(`/product/${updated.slug}`);
  if (existing.slug !== updated.slug) revalidatePath(`/product/${existing.slug}`);
  return ok({ id, slug: updated.slug });
}

export async function DELETE(_request: Request, context: Params) {
  const check = await guard("write");
  if (check.error) return check.error;
  await connectDB();
  const { id } = await context.params;
  const deleted = await Product.findByIdAndDelete(id).lean<IProduct>();
  if (!deleted) return fail("Product not found.", 404);

  await logActivity({
    actor: check.admin!, action: "product.delete", entity: "Product",
    entityId: id, details: deleted.name,
  });
  revalidatePath("/");
  revalidatePath("/shop");
  return ok({ id });
}
