import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/guards";
import { connectDB } from "@/lib/db/connect";
import { Category, NavItem, type ICategory, type INavItem } from "@/models";

type NavDoc = INavItem & { _id: string };
import { AdminPageHeader } from "@/components/admin/ui";
import { NavigationManager } from "@/components/admin/NavigationManager";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Navigation" };

export default async function AdminNavigationPage() {
  await requireAdmin("navigation:write");
  await connectDB();
  const [items, categories] = await Promise.all([
    NavItem.find({}).sort({ order: 1 }).lean<NavDoc[]>(),
    Category.find({ isActive: true }).sort({ order: 1, name: 1 }).lean<ICategory[]>(),
  ]);

  return (
    <div>
      <AdminPageHeader
        title="Navigation menu"
        description="The live header menu. Add dropdown children, reorder items and hide any entry."
      />
      <NavigationManager
        items={items.map((item) => ({
          _id: String(item._id),
          label: item.label,
          url: item.url,
          layout: item.layout ?? "auto",
          children: item.children.map((child) => ({ label: child.label, url: child.url })),
          order: item.order,
          isVisible: item.isVisible,
        }))}
        categoryOptions={categories
          .filter((category) => !category.parent)
          .map((category) => ({
            _id: String(category._id),
            name: category.name,
            slug: category.slug,
            section: category.section ?? "both",
          }))}
      />
    </div>
  );
}
