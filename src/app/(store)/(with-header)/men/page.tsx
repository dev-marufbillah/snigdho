import type { Metadata } from "next";
import { getSectionShop } from "@/services/sectionShop";
import { SectionShop } from "@/components/store/SectionShop";

// Cached like the rest of the public shell; admin writes revalidate the tag.
export const revalidate = 60;

export const metadata: Metadata = {
  title: "Men's Fashion — Snigdho Fashion",
  description: "Tailoring, knitwear and leather built to last.",
  alternates: { canonical: "/men" },
};

export default async function MenShopPage() {
  const data = await getSectionShop("men");
  return (
    <SectionShop
      section="men"
      title="Men's Fashion"
      tagline="The man's wardrobe"
      banner={data.banner}
      categories={data.categories}
      collections={data.collections}
      newArrivals={data.newArrivals}
      bestSellers={data.bestSellers}
      totalProducts={data.totalProducts}
    />
  );
}
