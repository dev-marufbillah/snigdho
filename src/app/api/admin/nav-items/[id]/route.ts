import { createCrud } from "@/lib/api/crud";
import { NavItem } from "@/models";
import { navItemSchema } from "@/lib/validations";

const crud = createCrud({
  model: NavItem,
  entity: "NavItem",
  readPermission: "navigation:write",
  writePermission: "navigation:write",
  createSchema: navItemSchema,
  updateSchema: navItemSchema.partial(),
  revalidate: ["/", "/admin/navigation"],
  tags: ["content:nav", "nav"],
});

export const GET = crud.getOne;
export const PATCH = crud.update;
export const PUT = crud.update;
export const DELETE = crud.remove;
