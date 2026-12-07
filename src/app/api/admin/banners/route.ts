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

export const GET = crud.list;
export const POST = crud.create;
