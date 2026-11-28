"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Field, inputClass, Button, Badge } from "@/components/ui";
import { addressSchema } from "@/lib/validations";
import { BD_DISTRICTS } from "@/lib/constants/bd";
import type { z } from "zod";

export interface AddressItem {
  _id: string;
  label: string;
  fullName: string;
  phone: string;
  district: string;
  city: string;
  area?: string;
  address: string;
  isDefault: boolean;
}

export function AddressManager({ addresses }: { addresses: AddressItem[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const { register, handleSubmit, reset, formState: { errors } } = useForm<z.infer<typeof addressSchema>>({
    resolver: zodResolver(addressSchema),
    defaultValues: { label: "Home", district: "Dhaka", isDefault: false },
  });

  async function onSubmit(values: z.infer<typeof addressSchema>) {
    setSaving(true);
    try {
      const res = await fetch("/api/account/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!json.ok) throw new Error(json.error ?? "Could not save address.");
      toast.success("Address saved.");
      reset({ label: "Home", district: "Dhaka", isDefault: false });
      setOpen(false);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save address.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this address?")) return;
    const res = await fetch(`/api/account/addresses/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Address deleted.");
      router.refresh();
    } else {
      toast.error("Could not delete address.");
    }
  }

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <h2 className="font-serif text-xl">Saved addresses</h2>
        <Button size="sm" variant="outline" onClick={() => setOpen((v) => !v)}>
          {open ? <><X size={14} /> Cancel</> : <><Plus size={14} /> Add address</>}
        </Button>
      </div>

      {open ? (
        <form onSubmit={handleSubmit(onSubmit)} className="mb-7 grid gap-4 border border-line bg-white/50 p-5 sm:grid-cols-2">
          <Field label="Label" htmlFor="label">
            <input id="label" className={inputClass} placeholder="Home / Office" {...register("label")} />
          </Field>
          <Field label="Recipient name" htmlFor="fullName" error={errors.fullName?.message}>
            <input id="fullName" className={inputClass} {...register("fullName")} />
          </Field>
          <Field label="Phone" htmlFor="phone" error={errors.phone?.message}>
            <input id="phone" className={inputClass} inputMode="tel" {...register("phone")} />
          </Field>
          <Field label="District" htmlFor="district" error={errors.district?.message}>
            <select id="district" className={inputClass} {...register("district")}>
              {BD_DISTRICTS.map((district) => (
                <option key={district} value={district}>{district}</option>
              ))}
            </select>
          </Field>
          <Field label="City / Area" htmlFor="city" error={errors.city?.message}>
            <input id="city" className={inputClass} {...register("city")} />
          </Field>
          <Field label="Area detail (optional)" htmlFor="area">
            <input id="area" className={inputClass} {...register("area")} />
          </Field>
          <Field label="Full address" htmlFor="address" error={errors.address?.message} className="sm:col-span-2">
            <textarea id="address" rows={2} className={inputClass} {...register("address")} />
          </Field>
          <label className="flex items-center gap-2 text-[12px] text-ink-soft sm:col-span-2">
            <input type="checkbox" className="accent-[#5b4030]" {...register("isDefault")} />
            Set as default address
          </label>
          <div className="sm:col-span-2">
            <Button type="submit" size="sm" disabled={saving}>
              {saving ? <><Loader2 size={14} className="animate-spin" /> Saving…</> : "Save address"}
            </Button>
          </div>
        </form>
      ) : null}

      {addresses.length ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {addresses.map((address) => (
            <div key={address._id} className="relative border border-line bg-white/40 p-4">
              <div className="mb-2 flex items-center gap-2">
                <span className="text-[11px] font-medium uppercase tracking-[0.14em]">{address.label}</span>
                {address.isDefault ? <Badge tone="dark">Default</Badge> : null}
              </div>
              <p className="text-[12.5px] leading-relaxed text-ink-soft">
                {address.fullName}<br />
                {address.phone}<br />
                {address.address}<br />
                {address.city}, {address.district}
              </p>
              <button
                type="button"
                onClick={() => remove(address._id)}
                aria-label="Delete address"
                className="absolute right-3 top-3 text-muted hover:text-red-700"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted">No saved addresses yet.</p>
      )}
    </div>
  );
}
