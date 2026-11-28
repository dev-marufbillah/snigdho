import { connectDB } from "@/lib/db/connect";
import { Address } from "@/models";
import { getCustomerSession } from "@/lib/auth/session";
import { addressSchema } from "@/lib/validations";
import { fail, ok, parseBody, guard } from "@/lib/api";

export const POST = guard(async (request: Request) => {
  const session = await getCustomerSession();
  if (!session) return fail("You need to sign in.", 401);

  const payload = await parseBody(request, addressSchema);
  await connectDB();

  const count = await Address.countDocuments({ user: session.sub });
  const isDefault = payload.isDefault || count === 0;
  if (isDefault) await Address.updateMany({ user: session.sub }, { $set: { isDefault: false } });

  const address = await Address.create({
    user: session.sub,
    label: payload.label || "Home",
    fullName: payload.fullName,
    phone: payload.phone,
    district: payload.district,
    city: payload.city,
    area: payload.area || undefined,
    address: payload.address,
    isDefault,
  });

  return ok({ id: String(address._id) }, { status: 201 });
});
