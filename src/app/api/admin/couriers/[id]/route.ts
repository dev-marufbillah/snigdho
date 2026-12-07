import { createCrud } from "@/lib/api/crud";
import { Courier } from "@/models";
import { courierSchema } from "@/lib/validations";

const crud = createCrud({
  model: Courier,
  entity: "Courier",
  readPermission: "couriers:write",
  writePermission: "couriers:write",
  createSchema: courierSchema,
  updateSchema: courierSchema.partial(),
  revalidate: ["/admin/couriers"],
  tags: [],
});

export const GET = crud.getOne;
export const PATCH = crud.update;
export const PUT = crud.update;
export const DELETE = crud.remove;
