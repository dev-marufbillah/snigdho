import { connectDB } from "@/lib/db/connect";
import { Review, Product } from "@/models";
import { getCurrentAdmin } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { reviewModerationSchema } from "@/lib/validations";
import { fail, ok, parseBody, guard } from "@/lib/api";
import { logActivity } from "@/lib/auth/activity";
import { revalidatePath } from "next/cache";
import type { Types } from "mongoose";

type Params = { params: Promise<{ id: string }> };

/** Recompute a product's rating average from approved reviews. */
async function recalcProductRating(productId: Types.ObjectId | string) {
  const approved = await Review.find({ product: productId, isApproved: true }).select("rating").lean<{ rating: number }[]>();
  const count = approved.length;
  const average = count ? approved.reduce((sum, r) => sum + r.rating, 0) / count : 0;
  await Product.updateOne(
    { _id: productId },
    { $set: { ratingAverage: Math.round(average * 10) / 10, ratingCount: count } },
  );
}

export const PATCH = guard(async (request: Request, context: Params) => {
  const admin = await getCurrentAdmin();
  if (!admin) return fail("You need to sign in.", 401);
  if (!hasPermission(admin.role, "reviews:write")) return fail("You do not have permission.", 403);

  const payload = await parseBody(request, reviewModerationSchema);
  await connectDB();
  const { id } = await context.params;

  const review = await Review.findByIdAndUpdate(id, { $set: payload }, { new: true }).lean();
  if (!review) return fail("Review not found.", 404);

  await recalcProductRating(review.product);
  await logActivity({
    actor: admin, action: "review.moderate", entity: "Review", entityId: id,
    details: payload.isApproved ? "approved" : "unapproved",
  });
  revalidatePath("/");
  return ok({ updated: true });
});

export const DELETE = guard(async (_request: Request, context: Params) => {
  const admin = await getCurrentAdmin();
  if (!admin) return fail("You need to sign in.", 401);
  if (!hasPermission(admin.role, "reviews:write")) return fail("You do not have permission.", 403);

  await connectDB();
  const { id } = await context.params;
  const review = await Review.findByIdAndDelete(id).lean();
  if (!review) return fail("Review not found.", 404);
  await recalcProductRating(review.product);
  await logActivity({ actor: admin, action: "review.delete", entity: "Review", entityId: id });
  return ok({ deleted: true });
});
