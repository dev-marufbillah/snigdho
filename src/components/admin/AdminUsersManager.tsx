"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminField, adminInput, ConfirmDialog, MobileList, Modal } from "@/components/admin/ui";
import { roleLabel, ROLE_PERMISSIONS } from "@/lib/permissions";
import { formatDate, cn } from "@/lib/utils";

export interface AdminUserRow {
  _id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  createdAt: string;
  lastLoginAt: string;
}

const ROLES = ["super_admin", "admin", "manager", "editor", "order_manager"] as const;

export function AdminUsersManager({
  admins,
  currentUserId,
}: {
  admins: AdminUserRow[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState<AdminUserRow | null>(null);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "admin" as string, isActive: true });

  async function create() {
    setSaving(true);
    setErrors({});
    try {
      const res = await fetch("/api/admin/admin-users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = (await res.json()) as { ok: boolean; error?: string; fieldErrors?: Record<string, string> };
      if (!json.ok) {
        if (json.fieldErrors) setErrors(json.fieldErrors);
        throw new Error(json.error ?? "Could not create the admin user.");
      }
      toast.success("Admin user created.");
      setOpen(false);
      setForm({ name: "", email: "", password: "", role: "admin", isActive: true });
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create the admin user.");
    } finally {
      setSaving(false);
    }
  }

  async function updateRole(admin: AdminUserRow, role: string) {
    const res = await fetch(`/api/admins/${admin._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    });
    if (res.ok) {
      toast.success("Role updated.");
      router.refresh();
    } else {
      const json = (await res.json()) as { error?: string };
      toast.error(json.error ?? "Could not update the role.");
    }
  }

  async function toggleActive(admin: AdminUserRow) {
    const res = await fetch(`/api/admins/${admin._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !admin.isActive }),
    });
    if (res.ok) {
      toast.success(admin.isActive ? "Admin deactivated." : "Admin activated.");
      router.refresh();
    } else {
      toast.error("Could not update the admin.");
    }
  }

  async function remove() {
    if (!confirm) return;
    const res = await fetch(`/api/admins/${confirm._id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Admin removed.");
      setConfirm(null);
      router.refresh();
    } else {
      const json = (await res.json()) as { error?: string };
      toast.error(json.error ?? "Could not remove the admin.");
    }
  }

  return (
    <div>
      <div className="mb-3 flex justify-end">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[11px] uppercase tracking-[0.12em] text-ivory hover:bg-brown-dark"
        >
          <Plus size={13} /> Add admin
        </button>
      </div>

      <div className="border border-line bg-white/70 p-0 sm:p-0">
        <MobileList
          items={admins}
          primary={(admin: AdminUserRow) => (
            <div className="min-w-0">
              <p className="truncate text-[12.5px] font-medium">
                {admin.name}
                {admin._id === currentUserId ? " (you)" : ""}
              </p>
              <p className="truncate text-[10.5px] text-muted">{admin.email}</p>
            </div>
          )}
          actions={(admin: AdminUserRow) =>
            admin._id !== currentUserId ? (
              <button type="button" onClick={() => setConfirm(admin)} aria-label="Remove admin" className="-m-1 p-2.5 text-muted hover:text-red-700">
                <Trash2 size={15} />
              </button>
            ) : null
          }
          fields={(admin: AdminUserRow) => [
            {
              label: "Role",
              value: (
                <select
                  value={admin.role}
                  onChange={(event) => updateRole(admin, event.target.value)}
                  disabled={admin._id === currentUserId}
                  aria-label={`Role for ${admin.name}`}
                  className="border border-line bg-white px-2 py-1 text-[11.5px] focus:border-brown focus:outline-none disabled:opacity-60"
                >
                  {ROLES.map((role) => (
                    <option key={role} value={role}>{roleLabel(role)}</option>
                  ))}
                </select>
              ),
            },
            {
              label: "Status",
              value: (
                <button
                  type="button"
                  onClick={() => toggleActive(admin)}
                  disabled={admin._id === currentUserId}
                  className={cn(
                    "px-2 py-0.5 text-[9.5px] uppercase tracking-[0.1em] disabled:opacity-60",
                    admin.isActive ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800",
                  )}
                >
                  {admin.isActive ? "Active" : "Disabled"}
                </button>
              ),
            },
            { label: "Last login", value: <span className="text-[11px] text-muted">{admin.lastLoginAt ? formatDate(admin.lastLoginAt) : "Never"}</span> },
          ]}
        />
        <div className="hidden overflow-x-auto sm:block">
        <table className="w-full min-w-[760px] text-left">
          <thead>
            <tr className="border-b border-line bg-[#faf8f4]">
              {["Admin", "Role", "Permissions", "Status", "Last login", ""].map((header) => (
                <th key={header} scope="col" className="px-3 py-2.5 text-[9.5px] font-medium uppercase tracking-[0.14em] text-muted">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {admins.map((admin) => (
              <tr key={admin._id} className="border-b border-line/60 hover:bg-[#faf8f4]">
                <td className="px-3 py-2.5">
                  <p className="text-[12.5px] font-medium">{admin.name}{admin._id === currentUserId ? " (you)" : ""}</p>
                  <p className="text-[10.5px] text-muted">{admin.email}</p>
                </td>
                <td className="px-3 py-2.5">
                  <select
                    value={admin.role}
                    onChange={(event) => updateRole(admin, event.target.value)}
                    disabled={admin._id === currentUserId}
                    aria-label={`Role for ${admin.name}`}
                    className="border border-line bg-white px-2 py-1 text-[11.5px] focus:border-brown focus:outline-none disabled:opacity-60"
                  >
                    {ROLES.map((role) => (
                      <option key={role} value={role}>{roleLabel(role)}</option>
                    ))}
                  </select>
                </td>
                <td className="px-3 py-2.5">
                  <span className="text-[11px] text-muted">
                    {(ROLE_PERMISSIONS[admin.role as keyof typeof ROLE_PERMISSIONS] ?? []).length} permissions
                  </span>
                </td>
                <td className="px-3 py-2.5">
                  <button
                    type="button"
                    onClick={() => toggleActive(admin)}
                    disabled={admin._id === currentUserId}
                    className={cn(
                      "px-2 py-0.5 text-[9.5px] uppercase tracking-[0.1em] disabled:opacity-60",
                      admin.isActive ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800",
                    )}
                  >
                    {admin.isActive ? "Active" : "Disabled"}
                  </button>
                </td>
                <td className="px-3 py-2.5 text-[11px] text-muted">
                  {admin.lastLoginAt ? formatDate(admin.lastLoginAt) : "Never"}
                </td>
                <td className="px-3 py-2.5 text-right">
                  {admin._id !== currentUserId ? (
                    <button type="button" onClick={() => setConfirm(admin)} aria-label="Remove admin" className="text-muted hover:text-red-700">
                      <Trash2 size={13} />
                    </button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>

      <div className="mt-4 border border-line bg-white/60 p-4">
        <p className="mb-2 text-[10.5px] font-medium uppercase tracking-[0.14em] text-muted">Role capabilities</p>
        <dl className="grid gap-2 text-[11px] sm:grid-cols-2">
          {ROLES.map((role) => (
            <div key={role} className="border border-line p-2">
              <dt className="font-medium text-ink">{roleLabel(role)}</dt>
              <dd className="mt-0.5 leading-relaxed text-muted">
                {ROLE_PERMISSIONS[role].join(" · ")}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Add admin user" description="The password can be changed by the user after signing in.">
        <div className="grid gap-3 sm:grid-cols-2">
          <AdminField label="Full name *" error={errors.name}>
            <input className={adminInput} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
          </AdminField>
          <AdminField label="Email *" error={errors.email}>
            <input className={adminInput} type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
          </AdminField>
          <AdminField label="Temporary password *" error={errors.password} hint="Minimum 8 characters with a letter and a number.">
            <input className={adminInput} type="text" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
          </AdminField>
          <AdminField label="Role *">
            <select className={adminInput} value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}>
              {ROLES.map((role) => (
                <option key={role} value={role}>{roleLabel(role)}</option>
              ))}
            </select>
          </AdminField>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={() => setOpen(false)} className="border border-line px-4 py-2 text-[11px] uppercase tracking-[0.1em] hover:border-ink">Cancel</button>
          <button type="button" onClick={create} disabled={saving} className="flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[11px] uppercase tracking-[0.1em] text-ivory hover:bg-brown-dark disabled:opacity-60">
            {saving ? <Loader2 size={12} className="animate-spin" /> : null} Create admin
          </button>
        </div>
      </Modal>

      <ConfirmDialog open={Boolean(confirm)} title="Remove admin?" message={`${confirm?.name} will lose all dashboard access immediately.`} onConfirm={remove} onCancel={() => setConfirm(null)} />
    </div>
  );
}
