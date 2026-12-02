"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminField, adminInput, AdminToggle, ConfirmDialog, MobileList, Modal } from "@/components/admin/ui";
import { formatBDT, formatDate, cn } from "@/lib/utils";

export interface CouponRow {
  _id: string;
  code: string;
  description: string;
  type: "percentage" | "fixed";
  value: number;
  minOrderAmount: number;
  maxDiscount: number | null;
  usageLimit: number | null;
  usedCount: number;
  perCustomerLimit: number;
  expiresAt: string;
  isActive: boolean;
}

export function CouponManager({ coupons }: { coupons: CouponRow[] }) {
  const router = useRouter();
  const [form, setForm] = useState<Partial<CouponRow> | null>(null);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState<CouponRow | null>(null);

  async function save() {
    if (!form) return;
    setSaving(true);
    setErrors({});
    try {
      const isEdit = Boolean(form._id);
      const res = await fetch(`/api/admin/coupons${isEdit ? `/${form._id}` : ""}`, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: form.code ?? "",
          description: form.description ?? "",
          type: form.type ?? "percentage",
          value: Number(form.value ?? 0),
          minOrderAmount: Number(form.minOrderAmount ?? 0),
          maxDiscount: form.maxDiscount ? Number(form.maxDiscount) : null,
          usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
          perCustomerLimit: Number(form.perCustomerLimit ?? 1),
          expiresAt: form.expiresAt || null,
          appliesTo: "all",
          isActive: form.isActive ?? true,
        }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string; fieldErrors?: Record<string, string> };
      if (!json.ok) {
        if (json.fieldErrors) setErrors(json.fieldErrors);
        throw new Error(json.error ?? "Could not save the coupon.");
      }
      toast.success(isEdit ? "Coupon updated." : "Coupon created.");
      setForm(null);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the coupon.");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!confirm) return;
    const res = await fetch(`/api/admin/coupons/${confirm._id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Coupon deleted.");
      setConfirm(null);
      router.refresh();
    } else {
      toast.error("Could not delete the coupon.");
    }
  }

  return (
    <div>
      <div className="mb-3 flex justify-end">
        <button
          type="button"
          onClick={() => setForm({ type: "percentage", value: 10, minOrderAmount: 0, perCustomerLimit: 1, isActive: true })}
          className="flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[11px] uppercase tracking-[0.12em] text-ivory hover:bg-brown-dark"
        >
          <Plus size={13} /> New coupon
        </button>
      </div>

      <div className="border border-line bg-white/70">
        <MobileList
          items={coupons}
          primary={(coupon: CouponRow) => (
            <div className="min-w-0">
              <p className="truncate font-mono text-[12px] font-medium">{coupon.code}</p>
              <p className="truncate text-[10.5px] text-muted">{coupon.description}</p>
            </div>
          )}
          actions={(coupon: CouponRow) => (
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => setForm(coupon)} aria-label="Edit coupon" className="-m-1 p-2.5 text-muted hover:text-ink">
                <Pencil size={15} />
              </button>
              <button type="button" onClick={() => setConfirm(coupon)} aria-label="Delete coupon" className="-m-1 p-2.5 text-muted hover:text-red-700">
                <Trash2 size={15} />
              </button>
            </div>
          )}
          fields={(coupon: CouponRow) => [
            {
              label: "Discount",
              value: (
                <span className="text-[12px]">
                  {coupon.type === "percentage" ? `${coupon.value}%` : formatBDT(coupon.value)}
                  {coupon.maxDiscount ? <span className="block text-[10px] text-muted">max {formatBDT(coupon.maxDiscount)}</span> : null}
                </span>
              ),
            },
            { label: "Min order", value: <span className="text-[12px]">{formatBDT(coupon.minOrderAmount)}</span> },
            { label: "Usage", value: <span className="text-[11.5px]">{coupon.usedCount}{coupon.usageLimit ? ` / ${coupon.usageLimit}` : ""}</span> },
            { label: "Expires", value: <span className="text-[11.5px] text-muted">{coupon.expiresAt ? formatDate(coupon.expiresAt) : "No expiry"}</span> },
            {
              label: "Status",
              value: (
                <span className={cn("px-2 py-0.5 text-[9.5px] uppercase tracking-[0.1em]", coupon.isActive ? "bg-emerald-50 text-emerald-800" : "bg-beige text-ink-soft")}>
                  {coupon.isActive ? "Active" : "Off"}
                </span>
              ),
            },
          ]}
        />
        <div className="hidden overflow-x-auto sm:block">
        <table className="w-full min-w-[760px] text-left">
          <thead>
            <tr className="border-b border-line bg-[#faf8f4]">
              {["Code", "Discount", "Min order", "Usage", "Expires", "Status", ""].map((header) => (
                <th key={header} scope="col" className="px-3 py-2.5 text-[9.5px] font-medium uppercase tracking-[0.14em] text-muted">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {coupons.length === 0 ? (
              <tr><td colSpan={7} className="px-3 py-14 text-center text-[12.5px] text-muted">No coupons yet.</td></tr>
            ) : (
              coupons.map((coupon) => (
                <tr key={coupon._id} className="border-b border-line/60 hover:bg-[#faf8f4]">
                  <td className="px-3 py-2.5">
                    <span className="font-mono text-[12px] font-medium">{coupon.code}</span>
                    <p className="text-[10.5px] text-muted">{coupon.description}</p>
                  </td>
                  <td className="px-3 py-2.5 text-[12px]">
                    {coupon.type === "percentage" ? `${coupon.value}%` : formatBDT(coupon.value)}
                    {coupon.maxDiscount ? <span className="block text-[10px] text-muted">max {formatBDT(coupon.maxDiscount)}</span> : null}
                  </td>
                  <td className="px-3 py-2.5 text-[12px]">{formatBDT(coupon.minOrderAmount)}</td>
                  <td className="px-3 py-2.5 text-[11.5px]">
                    {coupon.usedCount}
                    {coupon.usageLimit ? ` / ${coupon.usageLimit}` : ""}
                  </td>
                  <td className="px-3 py-2.5 text-[11.5px] text-muted">
                    {coupon.expiresAt ? formatDate(coupon.expiresAt) : "No expiry"}
                  </td>
                  <td className="px-3 py-2.5">
                    <span className={cn("px-2 py-0.5 text-[9.5px] uppercase tracking-[0.1em]", coupon.isActive ? "bg-emerald-50 text-emerald-800" : "bg-beige text-ink-soft")}>
                      {coupon.isActive ? "Active" : "Off"}
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex justify-end gap-1">
                      <button type="button" onClick={() => setForm(coupon)} aria-label="Edit coupon" className="-m-1 p-2.5 text-muted hover:text-ink sm:m-0 sm:p-1.5">
                        <Pencil size={13} />
                      </button>
                      <button type="button" onClick={() => setConfirm(coupon)} aria-label="Delete coupon" className="-m-1 p-2.5 text-muted hover:text-red-700 sm:m-0 sm:p-1.5">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        </div>
      </div>

      <Modal open={Boolean(form)} onClose={() => setForm(null)} title={form?._id ? "Edit coupon" : "New coupon"}>
        {form ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <AdminField label="Code *" error={errors.code} hint="Letters, numbers, dash or underscore">
              <input className={adminInput} value={form.code ?? ""} onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })} />
            </AdminField>
            <AdminField label="Type">
              <select className={adminInput} value={form.type ?? "percentage"} onChange={(event) => setForm({ ...form, type: event.target.value as "percentage" | "fixed" })}>
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed amount (৳)</option>
              </select>
            </AdminField>
            <AdminField label="Value *" error={errors.value}>
              <input type="number" min={0} className={adminInput} value={form.value ?? 0} onChange={(event) => setForm({ ...form, value: Number(event.target.value) })} />
            </AdminField>
            <AdminField label="Minimum order (৳)">
              <input type="number" min={0} className={adminInput} value={form.minOrderAmount ?? 0} onChange={(event) => setForm({ ...form, minOrderAmount: Number(event.target.value) })} />
            </AdminField>
            <AdminField label="Max discount (৳)" hint="Percentage coupons only">
              <input type="number" min={0} className={adminInput} value={form.maxDiscount ?? ""} onChange={(event) => setForm({ ...form, maxDiscount: event.target.value ? Number(event.target.value) : null })} />
            </AdminField>
            <AdminField label="Total usage limit" hint="Leave blank for unlimited">
              <input type="number" min={0} className={adminInput} value={form.usageLimit ?? ""} onChange={(event) => setForm({ ...form, usageLimit: event.target.value ? Number(event.target.value) : null })} />
            </AdminField>
            <AdminField label="Per-customer limit">
              <input type="number" min={1} className={adminInput} value={form.perCustomerLimit ?? 1} onChange={(event) => setForm({ ...form, perCustomerLimit: Number(event.target.value) })} />
            </AdminField>
            <AdminField label="Expiry date">
              <input type="date" className={adminInput} value={form.expiresAt ?? ""} onChange={(event) => setForm({ ...form, expiresAt: event.target.value })} />
            </AdminField>
            <AdminField label="Description" className="sm:col-span-2">
              <input className={adminInput} value={form.description ?? ""} onChange={(event) => setForm({ ...form, description: event.target.value })} />
            </AdminField>
            <div className="border border-line bg-white px-2 py-1 sm:col-span-2">
              <AdminToggle checked={Boolean(form.isActive)} onChange={(value) => setForm({ ...form, isActive: value })} label="Coupon active" />
            </div>
            <div className="sm:col-span-2 flex justify-end gap-2">
              <button type="button" onClick={() => setForm(null)} className="border border-line px-4 py-2 text-[11px] uppercase tracking-[0.1em] hover:border-ink">Cancel</button>
              <button type="button" onClick={save} disabled={saving} className="flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[11px] uppercase tracking-[0.1em] text-ivory hover:bg-brown-dark disabled:opacity-60">
                {saving ? <Loader2 size={12} className="animate-spin" /> : null} Save coupon
              </button>
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog open={Boolean(confirm)} title="Delete coupon?" message={`Code “${confirm?.code}” will stop working immediately.`} onConfirm={remove} onCancel={() => setConfirm(null)} />
    </div>
  );
}
