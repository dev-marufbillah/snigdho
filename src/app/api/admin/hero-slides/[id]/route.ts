import { createCrud } from "@/lib/api/crud";
import { HeroSlide } from "@/models";
import { heroSlideSchema } from "@/lib/validations";

const crud = createCrud({
  model: HeroSlide,
  entity: "HeroSlide",
  readPermission: "homepage:write",
  writePermission: "homepage:write",
  createSchema: heroSlideSchema,
  updateSchema: heroSlideSchema.partial(),
  revalidate: ["/", "/admin/homepage"],
  tags: ["content:hero"],
});

export const GET = crud.getOne;
export const PATCH = crud.update;
export const PUT = crud.update;
export const DELETE = crud.remove;
