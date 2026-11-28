"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { AdminField, adminInput } from "@/components/admin/ui";
import { BD_DISTRICTS } from "@/lib/constants/bd";
import { formatBDT } from "@/lib/utils";

export interface ShippingValues {
  insideDhaka: number;
  outsideDhaka: number;
  freeShippingThreshold: number;
  estimatedDelivery: string;
  returnWindowDays: number;
  districtRates: { district: string; charge: number }[];
}

export function ShippingManager({ initial }: { initial: ShippingValues }) {
  const router = useRouter();
  const [form, setForm] = useState<ShippingValues>(initial);
  const [saving, setSaving] = useState(false);
  const [newDistrict, setNewDistrict] = useState({ district: "", charge: 130 });

  async function save() {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/shipping", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, zones: [] }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!json.ok) throw new Error(json.error ?? "Could not save shipping settings.");
      toast.success("Shipping settings saved.");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save shipping settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
      <div className="space-y-4">
        <div className="border border-line bg-white/70 p-4">
          <p className="mb-3 text-[10.5px] font-medium uppercase tracking-[0.14em] text-muted">Base charges</p>
          <div className="grid gap-3 sm:grid-cols-3">
            <AdminField label="Inside Dhaka (৳)">
              <input type="number" min={0} className={adminInput} value={form.insideDhaka} onChange={(event) => setForm({ ...form, insideDhaka: Number(event.target.value) })} />
            </AdminField>
            <AdminField label="Outside Dhaka (৳)">
              <input type="number" min={0} className={adminInput} value={form.outsideDhaka} onChange={(event) => setForm({ ...form, outsideDhaka: Number(event.target.value) })} />
            </AdminField>
            <AdminField label="Free shipping over (৳)" hint="0 disables free shipping">
              <input type="number" min={0} className={adminInput} value={form.freeShippingThreshold} onChange={(event) => setForm({ ...form, freeShippingThreshold: Number(event.target.value) })} />
            </AdminField>
            <AdminField label="Return window (days)">
              <input type="number" min={0} max={90} className={adminInput} value={form.returnWindowDays} onChange={(event) => setForm({ ...form, returnWindowDays: Number(event.target.value) })} />
            </AdminField>
            <AdminField label="Estimated delivery text" className="sm:col-span-2" hint="Shown at checkout and on tracking">
              <input className={adminInput} value={form.estimatedDelivery} onChange={(event) => setForm({ ...form, estimatedDelivery: event.target.value })} />
            </AdminField>
          </div>
        </div>

        <div className="border border-line bg-white/70 p-4">
          <p className="mb-2 text-[10.5px] font-medium uppercase tracking-[0.14em] text-muted">District-specific rates</p>
          <p className="mb-3 text-[11px] text-muted">
            Overrides the base charge for specific districts. Anything not listed uses the inside/outside Dhaka rule.
          </p>
          <div className="space-y-2">
            {form.districtRates.map((rate, index) => (
              <div key={`${rate.district}-${index}`} className="flex items-center gap-2">
                <input
                  className={adminInput}
                  value={rate.district}
                  onChange={(event) => {
                    const districtRates = [...form.districtRates];
                    districtRates[index] = { ...rate, district: event.target.value };
                    setForm({ ...form, districtRates });
                  }}
                />
                <input
                  type="number"
                  min={0}
                  className={`${adminInput} w-28`}
                  value={rate.charge}
                  onChange={(event) => {
                    const districtRates = [...form.districtRates];
                    districtRates[index] = { ...rate, charge: Number(event.target.value) };
                    setForm({ ...form, districtRates });
                  }}
                />
                <button
                  type="button"
                  onClick={() => setForm({ ...form, districtRates: form.districtRates.filter((_, i) => i !== index) })}
                  aria-label="Remove district rate"
                  className="shrink-0 text-muted hover:text-red-700"
                >
                  <X size={13} />
                </button>
              </div>
            ))}
            <div className="flex items-center gap-2 border-t border-line pt-2">
              <select
                className={adminInput}
                value={newDistrict.district}
                onChange={(event) => setNewDistrict({ ...newDistrict, district: event.target.value })}
              >
                <option value="">Select district…</option>
                {BD_DISTRICTS.map((district) => (
                  <option key={district} value={district}>{district}</option>
                ))}
              </select>
              <input
                type="number"
                min={0}
                className={`${adminInput} w-28`}
                value={newDistrict.charge}
                onChange={(event) => setNewDistrict({ ...newDistrict, charge: Number(event.target.value) })}
              />
              <button
                type="button"
                onClick={() => {
                  if (!newDistrict.district) return;
                  setForm({
                    ...form,
                    districtRates: [...form.districtRates.filter((rate) => rate.district !== newDistrict.district), newDistrict],
                  });
                  setNewDistrict({ district: "", charge: 130 });
                }}
                className="flex shrink-0 items-center gap-1 border border-line px-2.5 py-2 text-[10.5px] uppercase tracking-[0.1em] hover:border-ink"
              >
                <Plus size={11} /> Add
              </button>
            </div>
          </div>
        </div>
      </div>

      <aside className="space-y-4">
        <div className="border border-line bg-white/70 p-4">
          <p className="mb-2 text-[10.5px] font-medium uppercase tracking-[0.14em] text-muted">Live preview</p>
          <dl className="space-y-2 text-[12px]">
            <div className="flex justify-between"><dt className="text-muted">Dhaka order ৳1,500</dt><dd>{formatBDT(form.insideDhaka)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Chattogram order ৳1,500</dt><dd>{formatBDT(form.outsideDhaka)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Order over threshold</dt><dd className="text-emerald-700">Free</dd></div>
          </dl>
          <p className="mt-3 border-t border-line pt-2 text-[10.5px] text-muted">
            Free delivery applies to orders of {formatBDT(form.freeShippingThreshold)} or more.
          </p>
        </div>
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="flex w-full items-center justify-center gap-1.5 rounded-full bg-ink py-2.5 text-[11px] uppercase tracking-[0.12em] text-ivory hover:bg-brown-dark disabled:opacity-60"
        >
          {saving ? <Loader2 size={12} className="animate-spin" /> : null} Save shipping
        </button>
      </aside>
    </div>
  );
}
