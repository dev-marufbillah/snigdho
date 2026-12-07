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
  sort: { order: 1, name: 1 },
});

export const GET = crud.list;
export const POST = crud.create;
