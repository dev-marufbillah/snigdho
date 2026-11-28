import { createCrud } from "@/lib/api/crud";
import { Coupon } from "@/models";
import { couponSchema } from "@/lib/validations";

const crud = createCrud({
  model: Coupon,
  entity: "Coupon",
  readPermission: "coupons:write",
  writePermission: "coupons:write",
  createSchema: couponSchema,
  updateSchema: couponSchema.partial(),
  revalidate: ["/admin/coupons"],
  tags: [],
});

export const GET = crud.getOne;
export const PATCH = crud.update;
export const PUT = crud.update;
export const DELETE = crud.remove;
