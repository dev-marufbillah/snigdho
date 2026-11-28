import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/guards";
import { connectDB } from "@/lib/db/connect";
import { User, type IUser } from "@/models";
import { AdminPageHeader } from "@/components/admin/ui";
import { AdminUsersManager } from "@/components/admin/AdminUsersManager";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin Users" };

export default async function AdminUsersPage() {
  const current = await requireAdmin("admins:write");
  await connectDB();
  const admins = await User.find({ role: { $ne: "customer" } })
    .select("name email role isActive createdAt lastLoginAt")
    .sort({ createdAt: 1 })
    .lean<IUser[]>();

  return (
    <div>
      <AdminPageHeader
        title="Admin users & roles"
        description="Only the Super Admin can manage roles. Every permission is enforced on the server."
      />
      <AdminUsersManager
        currentUserId={String(current._id)}
        admins={admins.map((admin) => ({
          _id: String(admin._id),
          name: admin.name,
          email: admin.email,
          role: admin.role,
          isActive: admin.isActive,
          createdAt: new Date(admin.createdAt).toISOString(),
          lastLoginAt: admin.lastLoginAt ? new Date(admin.lastLoginAt).toISOString() : "",
        }))}
      />
    </div>
  );
}
