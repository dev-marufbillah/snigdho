import { createCrud } from "@/lib/api/crud";
import { Collection } from "@/models";
import { collectionSchema } from "@/lib/validations";

const crud = createCrud({
  model: Collection,
  entity: "Collection",
  readPermission: "categories:read",
  writePermission: "collections:write",
  createSchema: collectionSchema,
  updateSchema: collectionSchema.partial(),
  revalidate: ["/", "/collections", "/admin/collections"],
  tags: ["content:collections", "content:menu"],
  slugField: "slug",
});

export const GET = crud.getOne;
export const PATCH = crud.update;
export const PUT = crud.update;
export const DELETE = crud.remove;
