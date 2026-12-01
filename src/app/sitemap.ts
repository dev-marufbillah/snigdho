import type { MetadataRoute } from "next";
import { connectDB } from "@/lib/db/connect";
import { Category, Collection, Page, Product } from "@/models";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    "", "/men", "/women", "/shop", "/categories", "/collections", "/new-arrivals", "/best-sellers", "/sale",
    "/about", "/contact", "/faq", "/track-order",
    "/privacy-policy", "/terms-conditions", "/shipping-policy", "/return-refund-policy",
  ].map((path) => ({
    url: `${base}${path}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.7,
  }));

  try {
    await connectDB();
    const [products, categories, collections, pages] = await Promise.all([
      Product.find({ status: "published" }).select("slug updatedAt").lean<{ slug: string; updatedAt: Date }[]>(),
      Category.find({ isActive: true }).select("slug updatedAt").lean<{ slug: string; updatedAt: Date }[]>(),
      Collection.find({ isActive: true }).select("slug updatedAt").lean<{ slug: string; updatedAt: Date }[]>(),
      Page.find({ isPublished: true }).select("slug updatedAt").lean<{ slug: string; updatedAt: Date }[]>(),
    ]);

    return [
      ...staticRoutes,
      ...products.map((p) => ({
        url: `${base}/product/${p.slug}`,
        lastModified: p.updatedAt ?? now,
        changeFrequency: "weekly" as const,
        priority: 0.9,
      })),
      ...categories.map((c) => ({
        url: `${base}/categories/${c.slug}`,
        lastModified: c.updatedAt ?? now,
        changeFrequency: "weekly" as const,
        priority: 0.8,
      })),
      ...collections.map((c) => ({
        url: `${base}/collections/${c.slug}`,
        lastModified: c.updatedAt ?? now,
        changeFrequency: "monthly" as const,
        priority: 0.6,
      })),
      ...pages.map((p) => ({
        url: `${base}/p/${p.slug}`,
        lastModified: p.updatedAt ?? now,
        changeFrequency: "yearly" as const,
        priority: 0.4,
      })),
    ];
  } catch {
    return staticRoutes;
  }
}
