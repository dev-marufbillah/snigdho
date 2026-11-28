import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/guards";
import { getShippingSettings } from "@/services/shipping";
import { AdminPageHeader } from "@/components/admin/ui";
import { ShippingManager } from "@/components/admin/ShippingManager";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Shipping" };

export default async function AdminShippingPage() {
  await requireAdmin("shipping:write");
  const settings = await getShippingSettings();

  return (
    <div>
      <AdminPageHeader
        title="Shipping & delivery"
        description="Delivery charges here drive checkout totals. Nothing is hardcoded in the storefront."
      />
      <ShippingManager
        initial={{
          insideDhaka: settings.insideDhaka,
          outsideDhaka: settings.outsideDhaka,
          freeShippingThreshold: settings.freeShippingThreshold,
          estimatedDelivery: settings.estimatedDelivery,
          returnWindowDays: settings.returnWindowDays,
          districtRates: (settings.districtRates ?? []).map((rate) => ({ district: rate.district, charge: rate.charge })),
        }}
      />
    </div>
  );
}
