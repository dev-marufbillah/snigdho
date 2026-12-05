import type { Metadata } from "next";
import { getSectionShop } from "@/services/sectionShop";
import { SectionShop } from "@/components/store/SectionShop";

// Cached like the rest of the public shell; admin writes revalidate the tag.
export const revalidate = 60;

export const metadata: Metadata = {
  title: "Women's Fashion — Snigdho Fashion",
  description: "Coats, knitwear and boots made for layering.",
  alternates: { canonical: "/women" },
};

export default async function WomenShopPage() {
  const data = await getSectionShop("women");
  return (
    <SectionShop
      section="women"
      title="Women's Fashion"
      tagline="The woman's wardrobe"
      banner={data.banner}
      categories={data.categories}
      collections={data.collections}
      newArrivals={data.newArrivals}
      bestSellers={data.bestSellers}
      totalProducts={data.totalProducts}
    />
  );
}
