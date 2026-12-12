import "server-only";
import { unstable_cache } from "next/cache";
import { connectDB } from "@/lib/db/connect";
import { ShippingSettings, type IShippingSettings } from "@/models";

export { BD_DISTRICTS, DHAKA_DISTRICTS } from "@/lib/constants/bd";
import { DHAKA_DISTRICTS } from "@/lib/constants/bd";

export const DEFAULT_SHIPPING = {
  insideDhaka: 70,
  outsideDhaka: 130,
  freeShippingThreshold: 3000,
  estimatedDelivery: "Inside Dhaka 1–2 days · Outside Dhaka 3–5 days",
  returnWindowDays: 7,
};

export async function getShippingSettings(): Promise<IShippingSettings> {
  await connectDB();
  const existing = await ShippingSettings.findOne({ key: "shipping" }).lean<IShippingSettings>();
  if (existing) return existing;
  const created = await ShippingSettings.create({ key: "shipping" });
  return created.toObject() as IShippingSettings;
}

/**
 * The promise a shopper is allowed to see on every page: what it costs, where it is free, how long
 * it takes, how long they have to send something back. Reads from the same settings doc the admin
 * edits in Shipping → nothing new to maintain.
 */
export type ShippingPromise = {
  insideDhaka: number;
  outsideDhaka: number;
  freeShippingThreshold: number;
  estimatedDelivery: string;
  returnWindowDays: number;
};

/** Cached for the public shell — the admin save already revalidates `shipping` writes. */
export const getCachedShippingPromise = unstable_cache(
  async (): Promise<ShippingPromise> => {
    try {
      const settings = await getShippingSettings();
      return {
        insideDhaka: settings.insideDhaka ?? DEFAULT_SHIPPING.insideDhaka,
        outsideDhaka: settings.outsideDhaka ?? DEFAULT_SHIPPING.outsideDhaka,
        freeShippingThreshold: settings.freeShippingThreshold ?? DEFAULT_SHIPPING.freeShippingThreshold,
        estimatedDelivery: settings.estimatedDelivery || DEFAULT_SHIPPING.estimatedDelivery,
        returnWindowDays: settings.returnWindowDays ?? DEFAULT_SHIPPING.returnWindowDays,
      };
    } catch {
      return { ...DEFAULT_SHIPPING };
    }
  },
  ["shipping-promise"],
  { tags: ["shipping"], revalidate: 300 },
);

/** Charge for a district, honouring per-district overrides, zones, and free shipping threshold. */
export function resolveShippingCharge(
  settings: Pick<
    IShippingSettings,
    "insideDhaka" | "outsideDhaka" | "freeShippingThreshold" | "districtRates" | "zones"
  >,
  district: string,
  subtotal: number,
): { charge: number; freeApplied: boolean } {
  const freeApplied = settings.freeShippingThreshold > 0 && subtotal >= settings.freeShippingThreshold;
  if (freeApplied) return { charge: 0, freeApplied: true };

  const rate = settings.districtRates?.find(
    (r) => r.district?.toLowerCase() === district.toLowerCase(),
  );
  if (rate && typeof rate.charge === "number") return { charge: rate.charge, freeApplied: false };

  const zone = settings.zones?.find((z) =>
    z.districts?.some((d) => d.toLowerCase() === district.toLowerCase()),
  );
  if (zone && typeof zone.charge === "number") return { charge: zone.charge, freeApplied: false };

  const isDhaka = DHAKA_DISTRICTS.some((d) => d.toLowerCase() === district.toLowerCase());
  return { charge: isDhaka ? settings.insideDhaka : settings.outsideDhaka, freeApplied: false };
}
