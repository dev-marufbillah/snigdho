import { createCrud } from "@/lib/api/crud";
import { Banner } from "@/models";
import { bannerSchema } from "@/lib/validations";

const crud = createCrud({
  model: Banner,
  entity: "Banner",
  readPermission: "homepage:write",
  writePermission: "homepage:write",
  createSchema: bannerSchema,
  updateSchema: bannerSchema.partial(),
  revalidate: ["/", "/admin/banners"],
  tags: ["content:hero", "content:sections"],
});

export const GET = crud.getOne;
export const PATCH = crud.update;
export const PUT = crud.update;
export const DELETE = crud.remove;
