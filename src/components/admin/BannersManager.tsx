"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { AdminField, adminInput, AdminToggle, ConfirmDialog, Modal } from "@/components/admin/ui";
import { cn } from "@/lib/utils";

export interface BannerRow {
  _id: string;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  ctaLabel: string;
  ctaUrl: string;
  placement: string;
  order: number;
  isActive: boolean;
}

const EMPTY: Partial<BannerRow> = {
  title: "", subtitle: "", description: "", image: "", ctaLabel: "", ctaUrl: "",
  placement: "homepage_mid", order: 0, isActive: true,
};

export function BannersManager({ banners }: { banners: BannerRow[] }) {
  const router = useRouter();
  const [form, setForm] = useState<Partial<BannerRow> | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState<BannerRow | null>(null);

  async function save() {
    if (!form) return;
    if (!form.image) {
      toast.error("Upload a banner image.");
      return;
    }
    setSaving(true);
    try {
      const isEdit = Boolean(form._id);
      const res = await fetch(`/api/admin/banners${isEdit ? `/${form._id}` : ""}`, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title ?? "",
          subtitle: form.subtitle ?? "",
          description: form.description ?? "",
          image: form.image,
          ctaLabel: form.ctaLabel ?? "",
          ctaUrl: form.ctaUrl ?? "",
          placement: form.placement ?? "homepage_mid",
          order: Number(form.order ?? 0),
          isActive: form.isActive ?? true,
        }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!json.ok) throw new Error(json.error ?? "Could not save the banner.");
      toast.success(isEdit ? "Banner updated." : "Banner created.");
      setForm(null);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the banner.");
    } finally {
      setSaving(false);
    }
  }

  async function toggle(banner: BannerRow) {
    const res = await fetch(`/api/admin/banners/${banner._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !banner.isActive }),
    });
    if (res.ok) router.refresh();
    else toast.error("Could not update the banner.");
  }

  async function remove() {
    if (!confirm) return;
    const res = await fetch(`/api/admin/banners/${confirm._id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Banner deleted.");
      setConfirm(null);
      router.refresh();
    } else {
      toast.error("Could not delete the banner.");
    }
  }

  return (
    <div>
      <div className="mb-3 flex justify-end">
        <button
          type="button"
          onClick={() => setForm({ ...EMPTY, order: banners.length + 1 })}
          className="flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[11px] uppercase tracking-[0.12em] text-ivory hover:bg-brown-dark"
        >
          <Plus size={13} /> New banner
        </button>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {banners.length === 0 ? (
          <p className="col-span-full border border-dashed border-line py-14 text-center text-[12.5px] text-muted">
            No banners yet.
          </p>
        ) : (
          banners.map((banner) => (
            <div key={banner._id} className="border border-line bg-white/70">
              <div className="relative h-36 bg-beige bg-cover bg-center" style={{ backgroundImage: `url(${banner.image})` }}>
                {!banner.isActive ? (
                  <span className="absolute right-2 top-2 bg-amber-100 px-1.5 py-0.5 text-[9px] uppercase tracking-[0.1em] text-amber-900">
                    Hidden
                  </span>
                ) : null}
                <span className="absolute left-2 top-2 bg-ink/80 px-1.5 py-0.5 text-[9px] uppercase tracking-[0.1em] text-ivory">
                  {banner.placement.replace(/_/g, " ")}
                </span>
              </div>
              <div className="p-3">
                <p className="text-[12.5px] font-medium">{banner.title}</p>
                <p className="text-[10.5px] text-muted">{banner.subtitle}</p>
                <div className="mt-2 flex items-center justify-between border-t border-line pt-2">
                  <div className="flex gap-1">
                    <button type="button" onClick={() => setForm(banner)} aria-label="Edit banner" className="p-1 text-muted hover:text-ink">
                      <Pencil size={12} />
                    </button>
                    <button type="button" onClick={() => toggle(banner)} aria-label="Toggle banner" className="p-1 text-muted hover:text-ink">
                      {banner.isActive ? <Eye size={12} /> : <EyeOff size={12} />}
                    </button>
                    <button type="button" onClick={() => setConfirm(banner)} aria-label="Delete banner" className="-m-1 p-2.5 text-muted hover:text-red-700 sm:m-0 sm:p-1">
                      <Trash2 size={12} />
                    </button>
                  </div>
                  <span className={cn("text-[10px]", banner.isActive ? "text-emerald-700" : "text-muted")}>
                    {banner.isActive ? "Live" : "Hidden"}
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <Modal open={Boolean(form)} onClose={() => setForm(null)} title={form?._id ? "Edit banner" : "New banner"} size="lg">
        {form ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <AdminField label="Title *">
              <input className={adminInput} value={form.title ?? ""} onChange={(event) => setForm({ ...form, title: event.target.value })} />
            </AdminField>
            <AdminField label="Subtitle">
              <input className={adminInput} value={form.subtitle ?? ""} onChange={(event) => setForm({ ...form, subtitle: event.target.value })} />
            </AdminField>
            <AdminField label="Description" className="sm:col-span-2">
              <textarea rows={2} className={adminInput} value={form.description ?? ""} onChange={(event) => setForm({ ...form, description: event.target.value })} />
            </AdminField>
            <AdminField label="Button label">
              <input className={adminInput} value={form.ctaLabel ?? ""} onChange={(event) => setForm({ ...form, ctaLabel: event.target.value })} />
            </AdminField>
            <AdminField label="Button URL">
              <input className={adminInput} value={form.ctaUrl ?? ""} onChange={(event) => setForm({ ...form, ctaUrl: event.target.value })} placeholder="/sale" />
            </AdminField>
            <AdminField label="Placement">
              <select className={adminInput} value={form.placement ?? "homepage_mid"} onChange={(event) => setForm({ ...form, placement: event.target.value })}>
                <option value="homepage_mid">Homepage — mid section</option>
                <option value="homepage_strip">Homepage — strip</option>
              </select>
            </AdminField>
            <AdminField label="Order">
              <input type="number" min={0} className={adminInput} value={form.order ?? 0} onChange={(event) => setForm({ ...form, order: Number(event.target.value) })} />
            </AdminField>
            <AdminField label="Banner image *" className="sm:col-span-2">
              <ImageUploader images={form.image ? [form.image] : []} onChange={(images) => setForm({ ...form, image: images[0] ?? "" })} folder="banners" single max={1} />
            </AdminField>
            <div className="border border-line bg-white px-2 py-1 sm:col-span-2">
              <AdminToggle checked={Boolean(form.isActive)} onChange={(value) => setForm({ ...form, isActive: value })} label="Banner visible" />
            </div>
            <div className="sm:col-span-2 flex justify-end gap-2">
              <button type="button" onClick={() => setForm(null)} className="border border-line px-4 py-2 text-[11px] uppercase tracking-[0.1em] hover:border-ink">Cancel</button>
              <button type="button" onClick={save} disabled={saving} className="flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[11px] uppercase tracking-[0.1em] text-ivory hover:bg-brown-dark disabled:opacity-60">
                {saving ? <Loader2 size={12} className="animate-spin" /> : null} Save banner
              </button>
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog open={Boolean(confirm)} title="Delete banner?" message="This banner will be removed from the homepage." onConfirm={remove} onCancel={() => setConfirm(null)} />
    </div>
  );
}
