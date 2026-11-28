import { connectDB } from "@/lib/db/connect";
import { Address } from "@/models";
import { getCustomerSession } from "@/lib/auth/session";
import { addressSchema } from "@/lib/validations";
import { fail, ok, parseBody, guard } from "@/lib/api";

type Params = { params: Promise<{ id: string }> };

export const PATCH = guard(async (request: Request, context: Params) => {
  const session = await getCustomerSession();
  if (!session) return fail("You need to sign in.", 401);

  const payload = await parseBody(request, addressSchema);
  await connectDB();
  const { id } = await context.params;

  // Scoped by user — a customer can never touch another customer's address.
  const existing = await Address.findOne({ _id: id, user: session.sub });
  if (!existing) return fail("Address not found.", 404);

  if (payload.isDefault) {
    await Address.updateMany({ user: session.sub }, { $set: { isDefault: false } });
  }

  await Address.updateOne(
    { _id: id, user: session.sub },
    {
      $set: {
        label: payload.label || "Home",
        fullName: payload.fullName,
        phone: payload.phone,
        district: payload.district,
        city: payload.city,
        area: payload.area || undefined,
        address: payload.address,
        ...(payload.isDefault ? { isDefault: true } : {}),
      },
    },
  );
  return ok({ updated: true });
});

export const DELETE = guard(async (_request: Request, context: Params) => {
  const session = await getCustomerSession();
  if (!session) return fail("You need to sign in.", 401);
  await connectDB();
  const { id } = await context.params;
  const result = await Address.deleteOne({ _id: id, user: session.sub });
  if (result.deletedCount === 0) return fail("Address not found.", 404);
  return ok({ deleted: true });
});
