import "server-only";
import { redirect } from "next/navigation";
import { getCurrentAdmin, getCurrentUser } from "@/lib/auth/session";
import { hasPermission, type Permission } from "@/lib/permissions";
import type { IUser } from "@/models";

export async function requireAdmin(permission?: Permission): Promise<IUser> {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  if (permission && !hasPermission(admin.role, permission)) {
    redirect("/admin/dashboard?denied=1");
  }
  return admin;
}

export async function requireCustomer(): Promise<IUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account");
  return user;
}
