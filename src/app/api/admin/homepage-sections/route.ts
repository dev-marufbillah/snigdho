import { createCrud } from "@/lib/api/crud";
import { HomepageSection } from "@/models";
import { homepageSectionSchema } from "@/lib/validations";

const crud = createCrud({
  model: HomepageSection,
  entity: "HomepageSection",
  readPermission: "homepage:write",
  writePermission: "homepage:write",
  createSchema: homepageSectionSchema,
  updateSchema: homepageSectionSchema.partial(),
  revalidate: ["/", "/admin/homepage"],
  tags: ["content:sections"],
});

export const GET = crud.list;
export const POST = crud.create;
