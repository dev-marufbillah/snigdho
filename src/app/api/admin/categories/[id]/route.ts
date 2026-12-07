import { createCrud } from "@/lib/api/crud";
import { Category } from "@/models";
import { categorySchema } from "@/lib/validations";

const crud = createCrud({
  model: Category,
  entity: "Category",
  readPermission: "categories:read",
  writePermission: "categories:write",
  createSchema: categorySchema,
  updateSchema: categorySchema.partial(),
  revalidate: ["/", "/shop", "/collections", "/admin/categories"],
  tags: ["content:categories", "content:menu", "content:sections"],
  slugField: "slug",
});

export const GET = crud.getOne;
export const PATCH = crud.update;
export const PUT = crud.update;
export const DELETE = crud.remove;
