import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/guards";
import { connectDB } from "@/lib/db/connect";
import { NavItem, type INavItem } from "@/models";

type NavDoc = INavItem & { _id: string };
import { AdminPageHeader } from "@/components/admin/ui";
import { NavigationManager } from "@/components/admin/NavigationManager";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Navigation" };

export default async function AdminNavigationPage() {
  await requireAdmin("navigation:write");
  await connectDB();
  const items = await NavItem.find({}).sort({ order: 1 }).lean<NavDoc[]>();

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
          children: item.children.map((child) => ({ label: child.label, url: child.url })),
          order: item.order,
          isVisible: item.isVisible,
        }))}
      />
    </div>
  );
}
