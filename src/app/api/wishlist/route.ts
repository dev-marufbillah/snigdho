import { connectDB } from "@/lib/db/connect";
import { Product, User, type IProduct } from "@/models";
import { getCustomerSession } from "@/lib/auth/session";
import { toCard } from "@/services/products";
import { reorderSchema } from "@/lib/validations";
import { fail, ok, parseBody, guard } from "@/lib/api";
import type { Types } from "mongoose";

/** GET /api/wishlist — products saved by the signed-in customer. */
export const GET = guard(async () => {
  const session = await getCustomerSession();
  if (!session) return fail("You need to sign in.", 401);

  await connectDB();
  const user = await User.findById(session.sub).select("wishlist").lean<{ wishlist: Types.ObjectId[] }>();
  const ids = user?.wishlist ?? [];
  if (!ids.length) return ok({ products: [] });

  const products = await Product.find({ _id: { $in: ids }, status: "published" })
    .populate("category", "name")
    .lean<(IProduct & { category?: { name?: string } })[]>();

  return ok({ products: products.map((p) => toCard(p, p.category?.name)) });
});

/** POST /api/wishlist — toggle a product in the wishlist. */
export const POST = guard(async (request: Request) => {
  const session = await getCustomerSession();
  if (!session) return fail("Please sign in to save items.", 401);

  const { ids } = await parseBody(request, reorderSchema);
  const productId = ids[0]!;

  await connectDB();
  const user = await User.findById(session.sub).select("wishlist");
  if (!user) return fail("Account not found.", 404);

  const wishlist = (user.wishlist ?? []).map(String);
  const exists = wishlist.includes(productId);
  user.wishlist = (exists
    ? wishlist.filter((id) => id !== productId)
    : [...wishlist, productId]) as unknown as Types.ObjectId[];
  await user.save();

  return ok({ saved: !exists });
});
