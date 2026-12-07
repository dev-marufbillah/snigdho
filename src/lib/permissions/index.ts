import type { AdminRole } from "@/models";

export type Permission =
  | "dashboard:view"
  | "products:read"
  | "products:write"
  | "categories:read"
  | "categories:write"
  | "collections:write"
  | "orders:read"
  | "orders:write"
  | "customers:read"
  | "customers:write"
  | "coupons:write"
  | "content:write"
  | "homepage:write"
  | "navigation:write"
  | "pages:write"
  | "reviews:write"
  | "newsletter:read"
  | "messages:read"
  | "messages:write"
  | "shipping:write"
  | "couriers:write"
  | "settings:write"
  | "admins:write"
  | "logs:read";

export const ROLE_PERMISSIONS: Record<AdminRole, Permission[]> = {
  super_admin: [
    "dashboard:view",
    "products:read",
    "products:write",
    "categories:read",
    "categories:write",
    "collections:write",
    "orders:read",
    "orders:write",
    "customers:read",
    "customers:write",
    "coupons:write",
    "content:write",
    "homepage:write",
    "navigation:write",
    "pages:write",
    "reviews:write",
    "newsletter:read",
    "messages:read",
    "messages:write",
    "shipping:write",
    "couriers:write",
    "settings:write",
    "admins:write",
    "logs:read",
  ],
  admin: [
    "dashboard:view",
    "products:read",
    "products:write",
    "categories:read",
    "categories:write",
    "collections:write",
    "orders:read",
    "orders:write",
    "customers:read",
    "customers:write",
    "coupons:write",
    "content:write",
    "homepage:write",
    "navigation:write",
    "pages:write",
    "reviews:write",
    "newsletter:read",
    "messages:read",
    "messages:write",
    "shipping:write",
    "couriers:write",
    "settings:write",
    "logs:read",
  ],
  manager: [
    "dashboard:view",
    "products:read",
    "products:write",
    "categories:read",
    "categories:write",
    "collections:write",
    "orders:read",
    "orders:write",
    "customers:read",
    "coupons:write",
    "reviews:write",
    "newsletter:read",
    "messages:read",
    "messages:write",
    "shipping:write",
    "couriers:write",
  ],
  editor: [
    "dashboard:view",
    "products:read",
    "categories:read",
    "content:write",
    "homepage:write",
    "navigation:write",
    "pages:write",
    "reviews:write",
    "messages:read",
  ],
  order_manager: [
    "dashboard:view",
    "orders:read",
    "orders:write",
    "customers:read",
    "products:read",
    "couriers:write",
  ],
};

export function hasPermission(role: AdminRole | "customer" | undefined, permission: Permission): boolean {
  if (!role || role === "customer") return false;
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function roleLabel(role: AdminRole | "customer"): string {
  const labels: Record<string, string> = {
    super_admin: "Super Admin",
    admin: "Admin",
    manager: "Manager",
    editor: "Editor",
    order_manager: "Order Manager",
    customer: "Customer",
  };
  return labels[role] ?? role;
}
