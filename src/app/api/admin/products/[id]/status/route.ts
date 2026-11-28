import { z } from "zod";
import { connectDB } from "@/lib/db/connect";
import { Product } from "@/models";
import { getCurrentAdmin } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { fail, ok, parseBody, guard } from "@/lib/api";
import { logActivity } from "@/lib/auth/activity";
import { revalidatePath } from "next/cache";

type Params = { params: Promise<{ id: string }> };

const schema = z.object({
  status: z.enum(["draft", "published"]).optional(),
  isFeatured: z.boolean().optional(),
  isNewArrival: z.boolean().optional(),
  isBestSeller: z.boolean().optional(),
});

/** PATCH /api/admin/products/[id]/status — quick publish / flag toggles. */
export const PATCH = guard(async (request: Request, context: Params) => {
  const admin = await getCurrentAdmin();
  if (!admin) return fail("You need to sign in.", 401);
  if (!hasPermission(admin.role, "products:write")) return fail("You do not have permission.", 403);

  const payload = await parseBody(request, schema);
  await connectDB();
  const { id } = await context.params;

  const updated = await Product.findByIdAndUpdate(id, { $set: payload }, { new: true }).lean();
  if (!updated) return fail("Product not found.", 404);

  await logActivity({
    actor: admin, action: "product.update", entity: "Product", entityId: id,
    details: JSON.stringify(payload),
  });
  revalidatePath("/");
  revalidatePath("/shop");
  return ok({ updated: true });
});
