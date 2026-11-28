import { z } from "zod";
import { ok, parseBody, guard } from "@/lib/api";
import { priceCart } from "@/services/pricing";
import { validateCoupon } from "@/services/coupons";
import { getCustomerSession } from "@/lib/auth/session";

const schema = z.object({
  code: z.string().trim().min(1),
  items: z
    .array(
      z.object({
        productId: z.string(),
        size: z.string().default(""),
        color: z.string().default(""),
        quantity: z.coerce.number().int().min(1).max(99),
      }),
    )
    .min(1),
});

/** POST /api/coupons/validate — server-authoritative coupon preview. */
export const POST = guard(async (request: Request) => {
  const payload = await parseBody(request, schema);
  const session = await getCustomerSession();

  const { lines, subtotal } = await priceCart(
    payload.items.map((item) => ({
      productId: item.productId,
      size: item.size ?? "",
      color: item.color ?? "",
      quantity: item.quantity,
    })),
  );
  const result = await validateCoupon({
    code: payload.code,
    lines: lines.map((l) => ({ productId: l.productId, quantity: l.quantity, lineTotal: l.lineTotal })),
    subtotal,
    userId: session?.sub ?? null,
  });

  return ok({
    valid: result.valid,
    discount: result.discount,
    message: result.message,
    subtotal,
  });
});
