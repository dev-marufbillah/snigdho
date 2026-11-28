import { createCrud } from "@/lib/api/crud";
import { Page } from "@/models";
import { pageSchema } from "@/lib/validations";

const crud = createCrud({
  model: Page,
  entity: "Page",
  readPermission: "pages:write",
  writePermission: "pages:write",
  createSchema: pageSchema,
  updateSchema: pageSchema.partial(),
  revalidate: ["/", "/admin/pages"],
  tags: ["pages"],
  slugField: "slug",
});

export const GET = crud.list;
export const POST = crud.create;
