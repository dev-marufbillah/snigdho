import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth/session";
import { connectDB } from "@/lib/db/connect";
import { Address } from "@/models";
import { AddressManager, type AddressItem } from "@/components/account/AddressManager";

export const metadata: Metadata = { title: "Addresses", robots: { index: false, follow: false } };

export default async function AddressesPage() {
  const user = await getCurrentUser();
  if (!user) return null;
  await connectDB();
  const addresses = await Address.find({ user: user._id }).sort({ isDefault: -1, createdAt: -1 }).lean<AddressItem[]>();

  return (
    <AddressManager
      addresses={addresses.map((a) => ({
        _id: String(a._id),
        label: a.label,
        fullName: a.fullName,
        phone: a.phone,
        district: a.district,
        city: a.city,
        area: a.area,
        address: a.address,
        isDefault: a.isDefault,
      }))}
    />
  );
}
