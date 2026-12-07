import "server-only";
import { connectDB } from "@/lib/db/connect";
import { SiteSettings, Footer, type ISiteSettings, type IFooter } from "@/models";
import { unstable_cache } from "next/cache";

export const FALLBACK_SITE = {
  siteName: "SNIGDHO FASHION",
  contactEmail: "hello@snigdho.com",
  phone: "+880 1700 000000",
  address: "House 12, Road 5, Gulshan, Dhaka 1212, Bangladesh",
  currency: "BDT",
  country: "Bangladesh",
  timezone: "Asia/Dhaka",
  colors: { primary: "#1c1917", secondary: "#f4efe7", accent: "#5b4030" },
  seo: {
    metaTitle: "SNIGDHO FASHION — Elegance in Every Layer",
    metaDescription:
      "Premium winter fashion from Bangladesh. Shop jackets, coats, sweaters and accessories crafted for elegance and warmth.",
    ogImage: "",
    keywords: "winter fashion, jackets, sweaters, coats, bangladesh",
    robots: "index,follow",
  },
  socials: { facebook: "", instagram: "", youtube: "", tiktok: "" },
  whatsapp: { number: "", enabled: true, message: "" },
  payments: {
    bkash: { enabled: true, number: "", accountType: "Personal", instructions: "" },
    nagad: { enabled: true, number: "", accountType: "Personal", instructions: "" },
    bank: {
      enabled: false,
      bankName: "",
      accountName: "",
      accountNumber: "",
      branch: "",
      routingNumber: "",
      instructions: "",
    },
    logos: { bkash: "", nagad: "", visa: "", mastercard: "", bank: "" },
  },
  store: {
    codEnabled: true,
    gatewayEnabled: false,
    lowStockThreshold: 5,
    allowGuestCheckout: true,
    orderPrefix: "SNG",
    announcement: "Free delivery on orders over ৳3,000 across Bangladesh.",
    announcementEnabled: true,
  },
};

export type SiteSettingsData = Omit<ISiteSettings, "_id" | "key">;

export async function getSiteSettings(): Promise<SiteSettingsData> {
  try {
    await connectDB();
    const doc = await SiteSettings.findOne({ key: "site" }).lean<ISiteSettings>();
    if (!doc) return FALLBACK_SITE as SiteSettingsData;
    const { _id: _ignoredId, key: _ignoredKey, ...rest } = doc;
    void _ignoredId;
    void _ignoredKey;
    /*
     * Older documents can be *partial* — the settings API `$set`s whatever the form sent, so a save
     * made by an older version of the dashboard can leave `whatsapp` as `{ enabled: true }` with no
     * `number` or `message` key at all. A shallow spread then hands that half-object to the UI, and
     * the first `settings.whatsapp.number.replace(...)` throws "Cannot read properties of undefined"
     * — which is exactly how the Store Settings screen died. Merge every nested group over its
     * fallback so each settings object is always complete.
     */
    const group = <T extends object>(fallback: T, value: T | undefined): T => ({
      ...fallback,
      ...(value ?? {}),
    });
    const payments = rest.payments ?? ({} as NonNullable<typeof rest.payments>);
    return {
      ...FALLBACK_SITE,
      ...rest,
      colors: group(FALLBACK_SITE.colors, rest.colors),
      seo: group(FALLBACK_SITE.seo, rest.seo),
      socials: group(FALLBACK_SITE.socials, rest.socials),
      whatsapp: group(FALLBACK_SITE.whatsapp, rest.whatsapp),
      store: group(FALLBACK_SITE.store, rest.store),
      payments: {
        ...FALLBACK_SITE.payments,
        ...payments,
        bkash: group(FALLBACK_SITE.payments.bkash, payments.bkash),
        nagad: group(FALLBACK_SITE.payments.nagad, payments.nagad),
        bank: group(FALLBACK_SITE.payments.bank, payments.bank),
        logos: group(FALLBACK_SITE.payments.logos, payments.logos),
      },
    } as SiteSettingsData;
  } catch {
    return FALLBACK_SITE as SiteSettingsData;
  }
}

/** Cached settings for the public shell (revalidated on admin writes). */
export const getCachedSiteSettings = unstable_cache(getSiteSettings, ["site-settings"], {
  tags: ["site-settings"],
  revalidate: 300,
});

export async function getFooter(): Promise<IFooter | null> {
  try {
    await connectDB();
    return await Footer.findOne({ key: "footer" }).lean<IFooter>();
  } catch {
    return null;
  }
}
