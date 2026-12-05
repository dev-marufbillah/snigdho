"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminField, adminInput, AdminToggle, ConfirmDialog, MobileList, Modal } from "@/components/admin/ui";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { slugify, cn } from "@/lib/utils";
import { SHOP_OPTIONS } from "@/lib/shops";

export interface AdminCategory {
  _id: string;
  name: string;
  slug: string;
  section: "men" | "women" | "both";
  description: string;
  image: string;
  parent: string;
  order: number;
  isActive: boolean;
  showInNav: boolean;
  productCount: number;
}

const EMPTY = {
  name: "", slug: "", section: "both", description: "", image: "", parent: "", order: 0,
  isActive: true, showInNav: true,
};

const SECTION_LABEL: Record<string, string> = {
  men: "Men's Fashion",
  women: "Women's Fashion",
  both: "Both shops",
};

const SECTION_TONE: Record<string, string> = {
  men: "bg-[#eef1f4] text-[#2f3f4f]",
  women: "bg-[#f7eef0] text-[#6b3444]",
  both: "bg-beige text-ink-soft",
};

export function CategoriesManager({ categories }: { categories: AdminCategory[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  const [form, setForm] = useState<Record<string, unknown>>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState<AdminCategory | null>(null);
  const [busy, setBusy] = useState(false);

  const roots = categories.filter((category) => !category.parent);

  /**
   * The whole tree, flattened depth-first, with the depth of every row. The admin used
   * to render root + one level only, so a sub-subcategory existed in the database but
   * never appeared here — and "New subcategory" was only offered on roots.
   */
  const walk = (parentId: string, depth: number): { category: AdminCategory; depth: number }[] =>
    categories
      .filter((category) => (category.parent ?? "") === parentId)
      .flatMap((category) => [{ category, depth }, ...walk(category._id, depth + 1)]);

  const ordered = walk("", 0);
  const flat = ordered.map((row) => row.category);
  const depthOf = (category: AdminCategory) => ordered.find((row) => row.category._id === category._id)?.depth ?? 0;
  /** Every category that is not itself or one of its own descendants — a valid parent. */
  const parentOptions = (current?: AdminCategory) => {
    if (!current) return flat;
    const descendants = new Set<string>();
    const collect = (id: string) => {
      for (const child of categories.filter((category) => (category.parent ?? "") === id)) {
        descendants.add(child._id);
        collect(child._id);
      }
    };
    collect(current._id);
    return flat.filter((category) => category._id !== current._id && !descendants.has(category._id));
  };

  function startCreate(parentId = "") {
    setEditing(null);
    const parent = categories.find((category) => category._id === parentId);
    setForm({
      ...EMPTY,
      parent: parentId,
      // A subcategory always lives in the same shop as its parent.
      section: parent?.section ?? "both",
      order: categories.filter((c) => c.parent === parentId).length + 1,
    });
    setErrors({});
    setOpen(true);
  }

  function startEdit(category: AdminCategory) {
    setEditing(category);
    setForm({ ...category });
    setErrors({});
    setOpen(true);
  }

  async function save() {
    setSaving(true);
    setErrors({});
    try {
      const payload = {
        ...form,
        order: Number(form.order || 0),
        parent: form.parent || "",
      };
      const res = await fetch(editing ? `/api/admin/categories/${editing._id}` : "/api/admin/categories", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { ok: boolean; error?: string; fieldErrors?: Record<string, string> };
      if (!json.ok) {
        if (json.fieldErrors) setErrors(json.fieldErrors);
        throw new Error(json.error ?? "Could not save the category.");
      }
      toast.success(editing ? "Category updated." : "Category created.");
      setOpen(false);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the category.");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!confirm) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/categories/${confirm._id}`, { method: "DELETE" });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!json.ok) throw new Error(json.error ?? "Could not delete the category.");
      toast.success("Category deleted.");
      setConfirm(null);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete the category.");
    } finally {
      setBusy(false);
    }
  }

  async function toggle(category: AdminCategory, key: "isActive" | "showInNav") {
    const res = await fetch(`/api/admin/categories/${category._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [key]: !category[key] }),
    });
    if (res.ok) router.refresh();
    else toast.error("Could not update the category.");
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-end gap-2">
        <button
          type="button"
          onClick={() => startCreate()}
          className="flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[11px] uppercase tracking-[0.12em] text-ivory hover:bg-brown-dark"
        >
          <Plus size={13} /> New category
        </button>
        <button
          type="button"
          onClick={() => startCreate(roots[0]?._id ?? "")}
          className="flex items-center gap-1.5 border border-line px-4 py-2 text-[11px] uppercase tracking-[0.12em] text-ink-soft hover:border-ink"
        >
          <Plus size={13} /> New subcategory
        </button>
      </div>

      <div className="border border-line bg-white/70">
        <MobileList
          items={flat}
          primary={(category: AdminCategory) => (
            <div
              className="flex min-w-0 items-center gap-2"
              style={{ paddingLeft: depthOf(category) * 14 }}
            >
              {depthOf(category) > 0 ? <span className="text-line">↳</span> : null}
              <span className="truncate text-[12.5px]">{category.name}</span>
              {depthOf(category) >= 2 ? (
                <span className="shrink-0 text-[9px] uppercase tracking-[0.1em] text-muted">L{depthOf(category) + 1}</span>
              ) : null}
            </div>
          )}
          actions={(category: AdminCategory) => (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => startCreate(category._id)}
                title="Add subcategory"
                aria-label="Add subcategory"
                className="-m-1 p-2.5 text-muted hover:text-brown"
              >
                <Plus size={15} />
              </button>
              <button type="button" onClick={() => startEdit(category)} aria-label="Edit" className="-m-1 p-2.5 text-muted hover:text-ink">
                <Pencil size={15} />
              </button>
              <button type="button" onClick={() => setConfirm(category)} aria-label="Delete" className="-m-1 p-2.5 text-muted hover:text-red-700">
                <Trash2 size={15} />
              </button>
            </div>
          )}
          fields={(category: AdminCategory) => [
            {
              label: "Section",
              value: (
                <span className={cn("px-2 py-0.5 text-[9.5px] uppercase tracking-[0.1em]", SECTION_TONE[category.section] ?? SECTION_TONE.both)}>
                  {SECTION_LABEL[category.section] ?? "Both"}
                </span>
              ),
            },
            { label: "Slug", value: <span className="text-[11.5px] text-muted">/{category.slug}</span> },
            { label: "Products", value: <span className="text-[12px]">{category.productCount}</span> },
            {
              label: "Active",
              value: (
                <button
                  type="button"
                  onClick={() => toggle(category, "isActive")}
                  className={cn(
                    "px-2 py-0.5 text-[9.5px] uppercase tracking-[0.1em]",
                    category.isActive ? "bg-emerald-50 text-emerald-800" : "bg-beige text-ink-soft",
                  )}
                >
                  {category.isActive ? "Active" : "Hidden"}
                </button>
              ),
            },
            {
              label: "In nav",
              value: (
                <button
                  type="button"
                  onClick={() => toggle(category, "showInNav")}
                  className={cn(
                    "px-2 py-0.5 text-[9.5px] uppercase tracking-[0.1em]",
                    category.showInNav ? "bg-beige text-ink-soft" : "bg-line/60 text-muted",
                  )}
                >
                  {category.showInNav ? "Yes" : "No"}
                </button>
              ),
            },
          ]}
        />
        <div className="hidden overflow-x-auto sm:block">
        <table className="w-full min-w-[820px] text-left">
          <thead>
            <tr className="border-b border-line bg-[#faf8f4]">
              {["Category", "Section", "Slug", "Products", "Order", "Active", "In nav", ""].map((header) => (
                <th key={header} scope="col" className="px-3 py-2.5 text-[9.5px] font-medium uppercase tracking-[0.14em] text-muted">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {categories.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-3 py-14 text-center text-[12.5px] text-muted">
                  No categories yet — create your first one.
                </td>
              </tr>
            ) : (
              ordered.map(({ category, depth }) => (
                <tr key={category._id} className="border-b border-line/60 hover:bg-[#faf8f4]">
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2" style={{ paddingLeft: depth * 18 }}>
                      {depth > 0 ? <span className="text-line">↳</span> : null}
                      <span className="text-[12.5px]">{category.name}</span>
                      {depth >= 2 ? (
                        <span className="text-[9px] uppercase tracking-[0.1em] text-muted">L{depth + 1}</span>
                      ) : null}
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className={cn("px-2 py-0.5 text-[9.5px] uppercase tracking-[0.1em]", SECTION_TONE[category.section] ?? SECTION_TONE.both)}>
                      {SECTION_LABEL[category.section] ?? "Both"}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-[11.5px] text-muted">/{category.slug}</td>
                  <td className="px-3 py-2.5 text-[12px]">{category.productCount}</td>
                  <td className="px-3 py-2.5 text-[12px]">{category.order}</td>
                  <td className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => toggle(category, "isActive")}
                      className={cn(
                        "px-2 py-0.5 text-[9.5px] uppercase tracking-[0.1em]",
                        category.isActive ? "bg-emerald-50 text-emerald-800" : "bg-beige text-ink-soft",
                      )}
                    >
                      {category.isActive ? "Active" : "Hidden"}
                    </button>
                  </td>
                  <td className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => toggle(category, "showInNav")}
                      className={cn(
                        "px-2 py-0.5 text-[9.5px] uppercase tracking-[0.1em]",
                        category.showInNav ? "bg-beige text-ink-soft" : "bg-line/60 text-muted",
                      )}
                    >
                      {category.showInNav ? "Yes" : "No"}
                    </button>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => startCreate(category._id)}
                        title="Add subcategory"
                        aria-label="Add subcategory"
                        className="-m-1 p-2.5 text-muted hover:text-brown sm:p-1.5"
                      >
                        <Plus size={13} />
                      </button>
                      <button type="button" onClick={() => startEdit(category)} aria-label="Edit" className="-m-1 p-2.5 text-muted hover:text-ink sm:m-0 sm:p-1.5">
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirm(category)}
                        aria-label="Delete"
                        className="-m-1 p-2.5 text-muted hover:text-red-700 sm:m-0 sm:p-1.5"
                      >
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

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Edit category" : form.parent ? "New subcategory" : "New category"}
        description={
          form.parent
            ? "A subcategory lives inside its parent category and inherits its shop."
            : "Categories appear in navigation, filters and the homepage category strip."
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <AdminField label="Name *" error={errors.name}>
            <input
              className={adminInput}
              value={String(form.name ?? "")}
              onChange={(event) =>
                setForm({
                  ...form,
                  name: event.target.value,
                  slug: editing ? form.slug : slugify(event.target.value),
                })
              }
            />
          </AdminField>
          <AdminField label="Slug *" error={errors.slug} hint="Appears in the URL">
            <input
              className={adminInput}
              value={String(form.slug ?? "")}
              onChange={(event) => setForm({ ...form, slug: slugify(event.target.value) })}
            />
          </AdminField>
          <AdminField
            label="Shop *"
            hint={form.parent ? "A subcategory always follows its parent's shop" : "Which shop the category lives in"}
          >
            <select
              className={adminInput}
              value={String(form.section ?? "both")}
              disabled={Boolean(form.parent)}
              onChange={(event) => setForm({ ...form, section: event.target.value })}
            >
              {SHOP_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </AdminField>
          <AdminField
            label="Parent category"
            hint={
              form.parent
                ? `Subcategory of ${categories.find((c) => c._id === form.parent)?.name ?? "another category"}`
                : "Leave as “top level” to make a category; pick a category to make a subcategory inside it"
            }
          >
            <select
              className={adminInput}
              value={String(form.parent ?? "")}
              onChange={(event) => {
                const parent = categories.find((c) => c._id === event.target.value);
                setForm({
                  ...form,
                  parent: event.target.value,
                  // A subcategory inherits its parent's shop and order slot.
                  section: parent ? parent.section : form.section,
                  order: event.target.value && !editing
                    ? categories.filter((c) => c.parent === event.target.value).length + 1
                    : form.order,
                });
              }}
            >
              <option value="">None — top-level category</option>
              {parentOptions(editing ?? undefined).map((option) => (
                <option key={option._id} value={option._id}>
                  {"— ".repeat(depthOf(option))}
                  {option.name}
                </option>
              ))}
            </select>
          </AdminField>
          <AdminField label="Display order">
            <input
              type="number"
              min={0}
              className={adminInput}
              value={String(form.order ?? 0)}
              onChange={(event) => setForm({ ...form, order: event.target.value })}
            />
          </AdminField>
          <AdminField label="Description" className="sm:col-span-2">
            <textarea
              rows={2}
              className={adminInput}
              value={String(form.description ?? "")}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
            />
          </AdminField>
          <AdminField label="Category image" className="sm:col-span-2">
            <ImageUploader
              images={form.image ? [String(form.image)] : []}
              onChange={(images) => setForm({ ...form, image: images[0] ?? "" })}
              folder="categories"
              max={1}
              single
            />
          </AdminField>
          <div className="border border-line bg-white px-2 py-1">
            <AdminToggle checked={Boolean(form.isActive)} onChange={(value) => setForm({ ...form, isActive: value })} label="Active" />
          </div>
          <div className="border border-line bg-white px-2 py-1">
            <AdminToggle checked={Boolean(form.showInNav)} onChange={(value) => setForm({ ...form, showInNav: value })} label="Show in navigation" />
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="border border-line px-4 py-2 text-[11px] uppercase tracking-[0.1em] text-ink-soft hover:border-ink"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[11px] uppercase tracking-[0.1em] text-ivory hover:bg-brown-dark disabled:opacity-60"
          >
            {saving ? <Loader2 size={12} className="animate-spin" /> : null}
            {editing ? "Save changes" : "Create category"}
          </button>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirm)}
        title="Delete category?"
        message={`“${confirm?.name}” will be deleted. Products in this category will need reassigning.`}
        onConfirm={remove}
        onCancel={() => setConfirm(null)}
        loading={busy}
      />
    </div>
  );
}
