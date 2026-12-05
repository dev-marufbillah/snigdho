"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { AdminField, adminInput, AdminToggle, ConfirmDialog, Modal } from "@/components/admin/ui";
import { slugify } from "@/lib/utils";
import { SHOP_OPTIONS, SHOP_SHORT_LABEL } from "@/lib/shops";

export interface CollectionRow {
  _id: string;
  name: string;
  slug: string;
  description: string;
  banner: string;
  section: "men" | "women" | "both";
  order: number;
  isActive: boolean;
  featured: boolean;
  productCount: number;
}

const EMPTY: Partial<CollectionRow> = {
  name: "", slug: "", description: "", banner: "", section: "both", order: 0, isActive: true, featured: false,
};

export function CollectionManager({ collections }: { collections: CollectionRow[] }) {
  const router = useRouter();
  const [form, setForm] = useState<Partial<CollectionRow> | null>(null);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState<CollectionRow | null>(null);

  async function save() {
    if (!form) return;
    setSaving(true);
    setErrors({});
    try {
      const isEdit = Boolean(form._id);
      const res = await fetch(`/api/admin/collections${isEdit ? `/${form._id}` : ""}`, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name ?? "",
          slug: form.slug ?? "",
          description: form.description ?? "",
          banner: form.banner ?? "",
          section: form.section ?? "both",
          order: Number(form.order ?? 0),
          isActive: form.isActive ?? true,
          featured: form.featured ?? false,
        }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string; fieldErrors?: Record<string, string> };
      if (!json.ok) {
        if (json.fieldErrors) setErrors(json.fieldErrors);
        throw new Error(json.error ?? "Could not save the collection.");
      }
      toast.success(isEdit ? "Collection updated." : "Collection created.");
      setForm(null);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the collection.");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!confirm) return;
    const res = await fetch(`/api/admin/collections/${confirm._id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Collection deleted.");
      setConfirm(null);
      router.refresh();
    } else {
      toast.error("Could not delete the collection.");
    }
  }

  return (
    <div>
      <div className="mb-3 flex justify-end">
        <button
          type="button"
          onClick={() => setForm({ ...EMPTY, order: collections.length + 1 })}
          className="flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[11px] uppercase tracking-[0.12em] text-ivory hover:bg-brown-dark"
        >
          <Plus size={13} /> New collection
        </button>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {collections.length === 0 ? (
          <p className="col-span-full border border-dashed border-line py-14 text-center text-[12.5px] text-muted">
            No collections yet.
          </p>
        ) : (
          collections.map((collection) => (
            <div key={collection._id} className="border border-line bg-white/70">
              <div className="relative h-32 bg-beige bg-cover bg-center" style={{ backgroundImage: collection.banner ? `url(${collection.banner})` : undefined }}>
                {!collection.isActive ? (
                  <span className="absolute right-2 top-2 bg-amber-100 px-1.5 py-0.5 text-[9px] uppercase tracking-[0.1em] text-amber-900">Hidden</span>
                ) : null}
                {collection.featured ? (
                  <span className="absolute left-2 top-2 bg-brown px-1.5 py-0.5 text-[9px] uppercase tracking-[0.1em] text-ivory">Featured</span>
                ) : null}
              </div>
              <div className="p-3">
                <p className="flex items-center gap-1.5 text-[12.5px] font-medium">
                  <span className="truncate">{collection.name}</span>
                  <span className="shrink-0 bg-beige px-1.5 py-0.5 text-[8.5px] uppercase tracking-[0.1em] text-ink-soft">
                    {SHOP_SHORT_LABEL[collection.section ?? "both"]}
                  </span>
                </p>
                <p className="line-clamp-2 text-[10.5px] text-muted">{collection.description}</p>
                <div className="mt-2 flex items-center justify-between border-t border-line pt-2">
                  <span className="text-[10.5px] text-muted">{collection.productCount} products</span>
                  <div className="flex gap-1">
                    <button type="button" onClick={() => setForm(collection)} aria-label="Edit collection" className="p-1 text-muted hover:text-ink">
                      <Pencil size={12} />
                    </button>
                    <button type="button" onClick={() => setConfirm(collection)} aria-label="Delete collection" className="-m-1 p-2.5 text-muted hover:text-red-700 sm:m-0 sm:p-1">
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <Modal open={Boolean(form)} onClose={() => setForm(null)} title={form?._id ? "Edit collection" : "New collection"} size="lg">
        {form ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <AdminField label="Name *" error={errors.name}>
              <input
                className={adminInput}
                value={form.name ?? ""}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value, slug: form._id ? form.slug : slugify(event.target.value) })
                }
              />
            </AdminField>
            <AdminField label="Slug *" error={errors.slug}>
              <input className={adminInput} value={form.slug ?? ""} onChange={(event) => setForm({ ...form, slug: slugify(event.target.value) })} />
            </AdminField>
            <AdminField label="Description" className="sm:col-span-2">
              <textarea rows={2} className={adminInput} value={form.description ?? ""} onChange={(event) => setForm({ ...form, description: event.target.value })} />
            </AdminField>
            <AdminField label="Shop *" hint="Which shop this edit belongs to">
              <select
                className={adminInput}
                value={form.section ?? "both"}
                onChange={(event) => setForm({ ...form, section: event.target.value as "men" | "women" | "both" })}
              >
                {SHOP_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </AdminField>
            <AdminField label="Order">
              <input type="number" min={0} className={adminInput} value={form.order ?? 0} onChange={(event) => setForm({ ...form, order: Number(event.target.value) })} />
            </AdminField>
            <AdminField label="Banner image" className="sm:col-span-2">
              <ImageUploader images={form.banner ? [form.banner] : []} onChange={(images) => setForm({ ...form, banner: images[0] ?? "" })} folder="collections" single max={1} />
            </AdminField>
            <div className="border border-line bg-white px-2 py-1">
              <AdminToggle checked={Boolean(form.isActive)} onChange={(value) => setForm({ ...form, isActive: value })} label="Active" />
            </div>
            <div className="border border-line bg-white px-2 py-1">
              <AdminToggle checked={Boolean(form.featured)} onChange={(value) => setForm({ ...form, featured: value })} label="Featured on homepage" />
            </div>
            <div className="sm:col-span-2 flex justify-end gap-2">
              <button type="button" onClick={() => setForm(null)} className="border border-line px-4 py-2 text-[11px] uppercase tracking-[0.1em] hover:border-ink">Cancel</button>
              <button type="button" onClick={save} disabled={saving} className="flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[11px] uppercase tracking-[0.1em] text-ivory hover:bg-brown-dark disabled:opacity-60">
                {saving ? <Loader2 size={12} className="animate-spin" /> : null} Save collection
              </button>
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog open={Boolean(confirm)} title="Delete collection?" message={`“${confirm?.name}” will be removed. Products stay in the catalogue.`} onConfirm={remove} onCancel={() => setConfirm(null)} />
    </div>
  );
}
