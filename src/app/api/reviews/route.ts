import { connectDB } from "@/lib/db/connect";
import { Order, Review } from "@/models";
import { reviewSchema } from "@/lib/validations";
import { fail, getClientIp, ok, parseBody, rateLimit, guard } from "@/lib/api";
import { getCustomerSession } from "@/lib/auth/session";

/**
 * POST /api/reviews — a signed-in customer may review a product they bought.
 * Reviews start unapproved and appear after moderation.
 */
export const POST = guard(async (request: Request) => {
  const limit = rateLimit(`review:${getClientIp(request)}`, 5, 60 * 60 * 1000);
  if (!limit.allowed) return fail("Too many review attempts. Please try later.", 429);

  const session = await getCustomerSession();
  if (!session) return fail("Please sign in to write a review.", 401);

  const payload = await parseBody(request, reviewSchema);
  await connectDB();

  const purchased = await Order.exists({
    user: session.sub,
    "items.product": payload.productId,
    status: { $ne: "cancelled" },
  });
  if (!purchased) return fail("You can review a product after purchasing it.", 403);

  const already = await Review.exists({ product: payload.productId, user: session.sub });
  if (already) return fail("You have already reviewed this product.", 409);

  await Review.create({
    product: payload.productId,
    user: session.sub,
    name: payload.name,
    rating: payload.rating,
    title: payload.title || undefined,
    comment: payload.comment,
    isApproved: false,
  });

  return ok({ submitted: true, message: "Thanks! Your review will appear after moderation." }, { status: 201 });
});
