import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/guards";
import { connectDB } from "@/lib/db/connect";
import { Category, HeroSlide, HomepageSection, Product, type ICategory, type IHeroSlide, type IHomepageSection } from "@/models";
import { AdminPageHeader } from "@/components/admin/ui";
import { HomepageBuilder } from "@/components/admin/HomepageBuilder";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Homepage" };

export default async function AdminHomepagePage() {
  await requireAdmin("homepage:write");
  await connectDB();
  const [slides, sections, categoryDocs, categoryCounts] = await Promise.all([
    HeroSlide.find({}).sort({ order: 1 }).lean<IHeroSlide[]>(),
    HomepageSection.find({}).sort({ order: 1 }).lean<IHomepageSection[]>(),
    Category.find({}).select("name image isActive").sort({ order: 1, name: 1 }).lean<ICategory[]>(),
    Product.aggregate<{ _id: string; count: number }>([
      { $group: { _id: "$category", count: { $sum: 1 } } },
    ]),
  ]);
  const countMap = new Map(categoryCounts.map((entry) => [String(entry._id), entry.count]));

  return (
    <div>
      <AdminPageHeader
        title="Homepage builder"
        description="Control the hero slider and every section below it. Changes go live immediately."
      />
      <HomepageBuilder
        slides={slides.map((slide) => ({
          _id: String(slide._id),
          eyebrow: slide.eyebrow ?? "",
          heading: slide.heading,
          description: slide.description ?? "",
          buttonText: slide.buttonText,
          buttonUrl: slide.buttonUrl,
          desktopImage: slide.desktopImage,
          mobileImage: slide.mobileImage ?? "",
          order: slide.order,
          isActive: slide.isActive,
        }))}
        sections={sections.map((section) => ({
          _id: String(section._id),
          type: section.type,
          title: section.title ?? "",
          subtitle: section.subtitle ?? "",
          limit: section.limit,
          order: section.order,
          isActive: section.isActive,
          categories: (section.categories ?? []).map(String),
        }))}
        categoryOptions={categoryDocs.map((category) => ({
          _id: String(category._id),
          name: category.name,
          image: category.image ?? "",
          isActive: category.isActive,
          productCount: countMap.get(String(category._id)) ?? 0,
        }))}
      />
    </div>
  );
}
