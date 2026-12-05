import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/guards";
import { AdminPageHeader } from "@/components/admin/ui";
import { CollectionManager } from "@/components/admin/CollectionManager";
import { connectDB } from "@/lib/db/connect";
import { Collection, Product, type ICollection } from "@/models";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Collections" };

export default async function AdminCollectionsPage() {
  await requireAdmin("categories:read");
  await connectDB();
  const [collections, counts] = await Promise.all([
    Collection.find({}).sort({ order: 1, name: 1 }).lean<ICollection[]>(),
    Product.aggregate<{ _id: string; count: number }>([
      { $unwind: "$collections" },
      { $group: { _id: "$collections", count: { $sum: 1 } } },
    ]),
  ]);
  const countMap = new Map(counts.map((entry) => [String(entry._id), entry.count]));

  return (
    <div>
      <AdminPageHeader
        title="Collections"
        description="Curated edits shown on the collections page and homepage. Assign products from each product's editor."
      />
      <CollectionManager
        collections={collections.map((collection) => ({
          _id: String(collection._id),
          name: collection.name,
          slug: collection.slug,
          description: collection.description ?? "",
          banner: collection.banner ?? "",
          section: collection.section ?? "both",
          order: collection.order,
          isActive: collection.isActive,
          featured: collection.featured,
          productCount: countMap.get(String(collection._id)) ?? 0,
        }))}
      />
    </div>
  );
}
