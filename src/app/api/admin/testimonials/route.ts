import { createCrud } from "@/lib/api/crud";
import { Testimonial } from "@/models";
import { testimonialSchema } from "@/lib/validations";

const crud = createCrud({
  model: Testimonial,
  entity: "Testimonial",
  readPermission: "content:write",
  writePermission: "content:write",
  createSchema: testimonialSchema,
  updateSchema: testimonialSchema.partial(),
  revalidate: ["/", "/admin/homepage"],
  tags: ["content:testimonials"],
});

export const GET = crud.list;
export const POST = crud.create;
