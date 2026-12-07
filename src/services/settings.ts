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
    return { ...FALLBACK_SITE, ...rest } as SiteSettingsData;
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
