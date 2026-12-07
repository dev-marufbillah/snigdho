import "server-only";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db/connect";
import { Coupon, Order, Product, ShippingSettings, SiteSettings, type IOrder } from "@/models";
import { priceCart, type CartLineInput } from "@/services/pricing";
import { validateCoupon } from "@/services/coupons";
import { resolveShippingCharge } from "@/services/shipping";
import { getShippingSettings } from "@/services/shipping";
import { getSiteSettings } from "@/services/settings";

export interface CreateOrderInput {
  customer: { name: string; phone: string; email?: string };
  shippingAddress: { district: string; city: string; area?: string; address: string; note?: string };
  items: CartLineInput[];
  couponCode?: string;
  paymentMethod: "cod" | "bkash" | "nagad" | "bank" | "card";
  paymentRef?: string;
  userId?: string | null;
}

export interface CreateOrderResult {
  order: IOrder;
}

export class OrderError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

/**
 * Creates an order:
 *  1. Re-prices every line from the DB (never trusts browser prices).
 *  2. Atomically decrements variant/product stock — fails if stock ran out.
 *  3. Validates the coupon, computes shipping and the final total.
 *  4. Rolls back any stock already taken if a later line fails.
 */
export async function createOrder(input: CreateOrderInput): Promise<IOrder> {
  await connectDB();

  const settings = await getSiteSettings();
  if (input.paymentMethod === "cod" && !settings.store.codEnabled) {
    throw new OrderError("Cash on Delivery is currently unavailable.", 400);
  }
  // Server-side mirror of the checkout UI: while the shop is COD-only, no order may
  // arrive with an online method even if a stale tab still offers the radio button.
  /*
   * bKash / Nagad / bank are MANUAL payments: the shopper sends the money to the number or account
   * in Admin → Settings → Payments and types the transaction id. They need no gateway account, only
   * a reference we can check. The card gateway is the only method that still needs SSLCommerz.
   */
  const manual = input.paymentMethod === "bkash" || input.paymentMethod === "nagad" || input.paymentMethod === "bank";
  const manualConfig =
    input.paymentMethod === "bkash" || input.paymentMethod === "nagad" || input.paymentMethod === "bank"
      ? settings.payments?.[input.paymentMethod]
      : undefined;
  if (manual) {
    if (!manualConfig?.enabled) {
      throw new OrderError("That payment method is not available right now — please choose another.", 400);
    }
    if (!input.paymentRef?.trim()) {
      throw new OrderError("Please enter the transaction id from your payment.", 400);
    }
  }
  if (input.paymentMethod === "card" && !settings.store.gatewayEnabled) {
    throw new OrderError("Card payment is not available yet — please choose another method.", 400);
  }

  const { lines, subtotal } = await priceCart(input.items);
  if (!lines.length) throw new OrderError("Your cart is empty or the products are unavailable.", 400);

  const problem = lines.find((line) => line.issue);
  if (problem) {
    throw new OrderError(`${problem.name}: ${problem.issue}.`, 409);
  }

  /* ── Atomically reserve stock ── */
  const decremented: { productId: string; size: string; color: string; quantity: number }[] = [];
  try {
    for (const line of lines) {
      const product = await Product.findById(line.productId);
      if (!product) throw new OrderError(`${line.name} is no longer available.`, 409);

      if (product.variants.length > 0) {
        // Conditional update: only succeeds when the exact variant has enough stock.
        const result = await Product.updateOne(
          {
            _id: product._id,
            variants: {
              $elemMatch: { size: line.size, color: line.color, stock: { $gte: line.quantity } },
            },
          },
          {
            $inc: { "variants.$[v].stock": -line.quantity, stock: -line.quantity },
          },
          {
            arrayFilters: [{ "v.size": line.size, "v.color": line.color }],
          },
        );
        if (result.modifiedCount === 0) {
          throw new OrderError(`${line.name} (${line.size}/${line.color}) just went out of stock.`, 409);
        }
      } else {
        const result = await Product.updateOne(
          { _id: product._id, stock: { $gte: line.quantity } },
          { $inc: { stock: -line.quantity } },
        );
        if (result.modifiedCount === 0) {
          throw new OrderError(`${line.name} just went out of stock.`, 409);
        }
      }
      decremented.push({
        productId: line.productId,
        size: line.size,
        color: line.color,
        quantity: line.quantity,
      });
    }

    /* ── Coupon & shipping (server-side, after pricing) ── */
    let discount = 0;
    let couponCode: string | undefined;
    if (input.couponCode) {
      const result = await validateCoupon({
        code: input.couponCode,
        lines: lines.map((l) => ({
          productId: l.productId,
          quantity: l.quantity,
          lineTotal: l.lineTotal,
        })),
        subtotal,
        userId: input.userId,
      });
      if (!result.valid) throw new OrderError(result.message, 400);
      discount = result.discount;
      couponCode = result.code;
    }

    const shippingSettings = await getShippingSettings();
    const { charge: shippingCharge } = resolveShippingCharge(
      shippingSettings,
      input.shippingAddress.district,
      subtotal,
    );

    const total = Math.max(0, subtotal - discount) + shippingCharge;

    const prefix = settings.store.orderPrefix || "SNG";
    const orderNumber = `${prefix}-${Date.now().toString().slice(-8)}${Math.floor(Math.random() * 90 + 10)}`;
    const trackingCode = `TRK${Math.random().toString(36).slice(2, 8).toUpperCase()}${Date.now().toString().slice(-4)}`;

    const order = await Order.create({
      orderNumber,
      trackingCode,
      user: input.userId || null,
      customer: {
        name: input.customer.name,
        phone: input.customer.phone,
        email: input.customer.email || undefined,
      },
      shippingAddress: {
        district: input.shippingAddress.district,
        city: input.shippingAddress.city,
        area: input.shippingAddress.area || undefined,
        address: input.shippingAddress.address,
        note: input.shippingAddress.note || undefined,
      },
      items: lines.map((line) => ({
        product: new mongoose.Types.ObjectId(line.productId),
        name: line.name,
        slug: line.slug,
        sku: line.sku,
        image: line.image,
        size: line.size,
        color: line.color,
        price: line.price,
        quantity: line.quantity,
        lineTotal: line.lineTotal,
      })),
      subtotal,
      discount,
      shippingCharge,
      total,
      couponCode,
      paymentMethod: input.paymentMethod,
      paymentRef: input.paymentRef?.trim() || undefined,
      paymentStatus: "unpaid",
      status: "pending",
      statusHistory: [{ status: "pending", note: "Order placed", at: new Date() }],
    });

    if (couponCode) {
      await Coupon.updateOne({ code: couponCode }, { $inc: { usedCount: 1 } });
    }

    // Update sold counters used by "Best Selling" sorting.
    for (const line of lines) {
      await Product.updateOne({ _id: line.productId }, { $inc: { soldCount: line.quantity } });
    }

    return order.toObject() as IOrder;
  } catch (error) {
    // Restore whatever stock we already reserved so we never leak inventory.
    for (const item of decremented) {
      const product = await Product.findById(item.productId);
      if (!product) continue;
      if (product.variants.length > 0) {
        await Product.updateOne(
          { _id: item.productId, "variants.size": item.size, "variants.color": item.color },
          { $inc: { "variants.$[v].stock": item.quantity, stock: item.quantity } },
          { arrayFilters: [{ "v.size": item.size, "v.color": item.color }] },
        );
      } else {
        await Product.updateOne({ _id: item.productId }, { $inc: { stock: item.quantity } });
      }
    }
    throw error;
  }
}

/** Restores stock for a cancelled / returned order exactly once. */
export async function restoreOrderStock(orderId: string): Promise<void> {
  await connectDB();
  const order = await Order.findById(orderId);
  if (!order || order.stockRestored) return;

  for (const item of order.items) {
    const product = await Product.findById(item.product);
    if (!product) continue;
    if (product.variants.length > 0 && item.size && item.color) {
      await Product.updateOne(
        { _id: item.product, "variants.size": item.size, "variants.color": item.color },
        { $inc: { "variants.$[v].stock": item.quantity, stock: item.quantity } },
        { arrayFilters: [{ "v.size": item.size, "v.color": item.color }] },
      );
    } else {
      await Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } });
    }
  }
  order.stockRestored = true;
  await order.save();
}

export async function getOrderByNumber(orderNumber: string): Promise<IOrder | null> {
  await connectDB();
  return Order.findOne({ orderNumber: orderNumber.trim().toUpperCase() }).lean<IOrder>();
}

/** Aggregate dashboard KPIs straight from the database. */
export async function getDashboardStats() {
  await connectDB();
  const [
    revenueAgg, totalOrders, pending, processing, completed, cancelled,
    totalProducts, activeProducts, allOrders, totalCustomers, lowStock, recentOrders,
    recentCustomers, newMessages,
  ] = await Promise.all([
    Order.aggregate<{ _id: null; total: number }>([
      { $match: { status: { $in: ["delivered", "shipped", "processing", "confirmed", "pending"] } } },
      { $group: { _id: null, total: { $sum: "$total" } } },
    ]),
    Order.countDocuments({}),
    Order.countDocuments({ status: "pending" }),
    Order.countDocuments({ status: { $in: ["confirmed", "processing", "shipped"] } }),
    Order.countDocuments({ status: "delivered" }),
    Order.countDocuments({ status: { $in: ["cancelled", "returned"] } }),
    Product.countDocuments({}),
    Product.countDocuments({ status: "published" }),
    Order.find({}).select("total status createdAt").sort({ createdAt: -1 }).limit(500).lean(),
    Order.distinct("customer.phone").then((v) => v.length),
    Product.countDocuments({ $expr: { $lte: ["$stock", "$lowStockThreshold"] }, status: "published" }),
    Order.find({}).sort({ createdAt: -1 }).limit(8).lean(),
    (await import("@/models")).User.find({ role: "customer" }).sort({ createdAt: -1 }).limit(6).lean(),
    // Contact enquiries the shop has not read yet.
    (await import("@/models")).ContactMessage.countDocuments({ status: "new" }),
  ]);

  // 30-day revenue series for the dashboard chart.
  const days = 30;
  const series: { date: string; revenue: number; orders: number }[] = [];
  const now = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const day = new Date(now);
    day.setUTCDate(day.getUTCDate() - i);
    const key = day.toISOString().slice(0, 10);
    series.push({ date: key, revenue: 0, orders: 0 });
  }
  const index = new Map(series.map((point, i) => [point.date, i]));
  for (const order of allOrders) {
    const key = new Date(order.createdAt).toISOString().slice(0, 10);
    const idx = index.get(key);
    if (idx === undefined) continue;
    if (!["cancelled", "returned"].includes(order.status)) {
      series[idx]!.revenue += order.total;
    }
    series[idx]!.orders += 1;
  }

  const bestSellers = await Product.find({ status: "published" })
    .select("name slug images price soldCount stock")
    .sort({ soldCount: -1 })
    .limit(5)
    .lean();

  return {
    revenue: revenueAgg[0]?.total ?? 0,
    totalOrders, pending, processing, completed, cancelled,
    totalProducts, activeProducts,
    totalCustomers: typeof totalCustomers === "number" ? totalCustomers : 0,
    lowStock,
    recentOrders,
    recentCustomers,
    newMessages,
    series,
    bestSellers,
  };
}

export async function ensureShippingSeeded() {
  await connectDB();
  const count = await ShippingSettings.countDocuments({});
  if (count === 0) await ShippingSettings.create({ key: "shipping" });
  const site = await SiteSettings.countDocuments({});
  if (site === 0) await SiteSettings.create({ key: "site" });
}
