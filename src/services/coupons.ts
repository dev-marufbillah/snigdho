import "server-only";
import { connectDB } from "@/lib/db/connect";
import { Coupon, Product, Order, type ICoupon } from "@/models";
import mongoose from "mongoose";

export interface CouponResult {
  valid: boolean;
  code?: string;
  discount: number;
  message: string;
}

interface CartLineForCoupon {
  productId: string;
  quantity: number;
  lineTotal: number;
}

/**
 * Server-side coupon validation. Called from /api/coupons/validate and from
 * order creation so a coupon can never be faked from the browser.
 */
export async function validateCoupon(params: {
  code: string;
  lines: CartLineForCoupon[];
  subtotal: number;
  userId?: string | null;
}): Promise<CouponResult> {
  await connectDB();
  const code = params.code.trim().toUpperCase();
  if (!code) return { valid: false, discount: 0, message: "Enter a coupon code." };

  const coupon = await Coupon.findOne({ code }).lean<ICoupon>();
  if (!coupon || !coupon.isActive) {
    return { valid: false, discount: 0, message: "This coupon code is not valid." };
  }

  const now = new Date();
  if (coupon.startsAt && coupon.startsAt > now) {
    return { valid: false, discount: 0, message: "This coupon is not active yet." };
  }
  if (coupon.expiresAt && coupon.expiresAt < now) {
    return { valid: false, discount: 0, message: "This coupon has expired." };
  }
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, discount: 0, message: "This coupon has reached its usage limit." };
  }
  if (coupon.minOrderAmount > 0 && params.subtotal < coupon.minOrderAmount) {
    return {
      valid: false,
      discount: 0,
      message: `Minimum order of ৳${coupon.minOrderAmount.toLocaleString("en-IN")} required.`,
    };
  }

  if (params.userId && coupon.perCustomerLimit > 0) {
    const used = await Order.countDocuments({ user: params.userId, couponCode: code });
    if (used >= coupon.perCustomerLimit) {
      return { valid: false, discount: 0, message: "You have already used this coupon." };
    }
  }

  // Determine eligible subtotal.
  let eligible = params.subtotal;
  if (coupon.appliesTo !== "all") {
    const productIds = params.lines.map((l) => l.productId);
    let eligibleIds: string[] = [];
    if (coupon.appliesTo === "products") {
      eligibleIds = coupon.products.map(String);
    } else {
      const products = await Product.find({
        _id: { $in: productIds.filter((id) => mongoose.Types.ObjectId.isValid(id)) },
        category: { $in: coupon.categories },
      })
        .select("_id")
        .lean<{ _id: mongoose.Types.ObjectId }[]>();
      eligibleIds = products.map((p) => String(p._id));
    }
    eligible = params.lines
      .filter((l) => eligibleIds.includes(l.productId))
      .reduce((sum, l) => sum + l.lineTotal, 0);
    if (eligible <= 0) {
      return { valid: false, discount: 0, message: "This coupon does not apply to your cart items." };
    }
  }

  let discount =
    coupon.type === "percentage" ? Math.round((eligible * coupon.value) / 100) : coupon.value;
  if (coupon.maxDiscount && discount > coupon.maxDiscount) discount = coupon.maxDiscount;
  if (discount > params.subtotal) discount = params.subtotal;

  return {
    valid: true,
    code,
    discount,
    message:
      coupon.type === "percentage"
        ? `${coupon.value}% off applied${coupon.maxDiscount ? ` (max ৳${coupon.maxDiscount})` : ""}.`
        : "Coupon applied.",
  };
}
