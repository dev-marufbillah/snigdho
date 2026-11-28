import { z } from "zod";
import { ok, parseBody, guard } from "@/lib/api";
import { priceCart } from "@/services/pricing";
import { getShippingSettings, resolveShippingCharge } from "@/services/shipping";

const schema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string(),
        size: z.string().default(""),
        color: z.string().default(""),
        quantity: z.coerce.number().int().min(1).max(99),
      }),
    )
    .default([]),
  district: z.string().trim().optional(),
});

/**
 * POST /api/checkout/quote
 * Returns trusted line prices, shipping charge and totals for the checkout
 * summary so the browser never calculates money on its own.
 */
export const POST = guard(async (request: Request) => {
  const payload = await parseBody(request, schema);
  const { lines, subtotal } = await priceCart(
    (payload.items ?? []).map((item) => ({
      productId: item.productId,
      size: item.size ?? "",
      color: item.color ?? "",
      quantity: item.quantity,
    })),
  );
  const settings = await getShippingSettings();

  const district = payload.district || "Dhaka";
  const { charge, freeApplied } = resolveShippingCharge(settings, district, subtotal);

  return ok({
    lines,
    subtotal,
    shippingCharge: charge,
    freeShippingApplied: freeApplied,
    freeShippingThreshold: settings.freeShippingThreshold,
    estimatedDelivery: settings.estimatedDelivery,
    total: subtotal + charge,
  });
});
