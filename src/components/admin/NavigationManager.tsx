"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Loader2, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { AdminField, adminInput, AdminToggle, ConfirmDialog, Modal } from "@/components/admin/ui";
import { cn } from "@/lib/utils";

export interface NavRow {
  _id: string;
  label: string;
  url: string;
  layout: "auto" | "mega" | "list" | "plain";
  children: { label: string; url: string }[];
  order: number;
  isVisible: boolean;
}

export interface NavCategoryOption {
  _id: string;
  name: string;
  slug: string;
  section: string;
}

const LAYOUTS: { value: NavRow["layout"]; title: string; copy: string }[] = [
  { value: "auto", title: "Automatic", copy: "Wide image menu when the item has categories, list otherwise" },
  { value: "mega", title: "Mega menu", copy: "Wide panel with category photos — best for Women, Men, Shop" },
  { value: "list", title: "Simple list", copy: "Clean two-column list of links — good for About, Help" },
  { value: "plain", title: "No dropdown", copy: "Just the link" },
];

export function NavigationManager({
  items,
  categoryOptions = [],
}: {
  items: NavRow[];
  categoryOptions?: NavCategoryOption[];
}) {
  const router = useRouter();
  const [form, setForm] = useState<Partial<NavRow> | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState<NavRow | null>(null);
  const sorted = [...items].sort((a, b) => a.order - b.order);

  async function save() {
    if (!form) return;
    setSaving(true);
    try {
      const isEdit = Boolean(form._id);
      const res = await fetch(`/api/admin/nav-items${isEdit ? `/${form._id}` : ""}`, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: form.label ?? "",
          url: form.url ?? "/",
          layout: form.layout ?? "auto",
          children: form.children ?? [],
          order: Number(form.order ?? sorted.length + 1),
          isVisible: form.isVisible ?? true,
        }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!json.ok) throw new Error(json.error ?? "Could not save the menu item.");
      toast.success(isEdit ? "Menu item updated." : "Menu item added.");
      setForm(null);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the menu item.");
    } finally {
      setSaving(false);
    }
  }

  async function move(item: NavRow, direction: -1 | 1) {
    const index = sorted.findIndex((entry) => entry._id === item._id);
    const target = sorted[index + direction];
    if (!target) return;
    await Promise.all([
      fetch(`/api/admin/nav-items/${item._id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ order: target.order }) }),
      fetch(`/api/admin/nav-items/${target._id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ order: item.order }) }),
    ]);
    router.refresh();
  }

  async function toggle(item: NavRow) {
    const res = await fetch(`/api/admin/nav-items/${item._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isVisible: !item.isVisible }),
    });
    if (res.ok) router.refresh();
    else toast.error("Could not update the menu item.");
  }

  async function remove() {
    if (!confirm) return;
    const res = await fetch(`/api/admin/nav-items/${confirm._id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Menu item deleted.");
      setConfirm(null);
      router.refresh();
    } else {
      toast.error("Could not delete the menu item.");
    }
  }

  return (
    <div>
      <div className="mb-3 flex justify-end">
        <button
          type="button"
          onClick={() => setForm({ url: "/", children: [], order: sorted.length + 1, isVisible: true })}
          className="flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[11px] uppercase tracking-[0.12em] text-ivory hover:bg-brown-dark"
        >
          <Plus size={13} /> Add menu item
        </button>
      </div>

      <div className="border border-line bg-white/70">
        {sorted.length === 0 ? (
          <p className="py-14 text-center text-[12.5px] text-muted">No menu items. Add your first link.</p>
        ) : (
          sorted.map((item, index) => (
            <div key={item._id} className="flex flex-wrap items-center gap-3 border-b border-line/70 px-3 py-2.5 last:border-b-0">
              <div className="flex flex-col">
                <button type="button" onClick={() => move(item, -1)} disabled={index === 0} aria-label="Move up" className="text-muted hover:text-ink disabled:opacity-25">
                  <ArrowUp size={11} />
                </button>
                <button type="button" onClick={() => move(item, 1)} disabled={index === sorted.length - 1} aria-label="Move down" className="text-muted hover:text-ink disabled:opacity-25">
                  <ArrowDown size={11} />
                </button>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-medium">{item.label}</p>
                <p className="text-[10.5px] text-muted">
                  {item.url} · {LAYOUTS.find((l) => l.value === (item.layout ?? "auto"))?.title}
                  {item.children.length ? ` · ${item.children.length} link(s)` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggle(item)}
                aria-label="Toggle visibility"
                className={cn("px-2 py-0.5 text-[9.5px] uppercase tracking-[0.1em]", item.isVisible ? "bg-emerald-50 text-emerald-800" : "bg-beige text-ink-soft")}
              >
                {item.isVisible ? "Visible" : "Hidden"}
              </button>
              <div className="flex gap-1">
                <button type="button" onClick={() => setForm(item)} className="px-1.5 py-1 text-[10px] uppercase tracking-[0.1em] text-brown hover:underline">
                  Edit
                </button>
                <button type="button" onClick={() => setConfirm(item)} aria-label="Delete item" className="-m-1 p-2.5 text-muted hover:text-red-700 sm:m-0 sm:p-1">
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <Modal open={Boolean(form)} onClose={() => setForm(null)} title={form?._id ? "Edit menu item" : "New menu item"}>
        {form ? (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <AdminField label="Label *">
                <input className={adminInput} value={form.label ?? ""} onChange={(event) => setForm({ ...form, label: event.target.value })} />
              </AdminField>
              <AdminField label="URL *" hint="e.g. /shop or /collections/the-winter-edit">
                <input className={adminInput} value={form.url ?? ""} onChange={(event) => setForm({ ...form, url: event.target.value })} />
              </AdminField>
              <AdminField label="Order">
                <input type="number" min={0} className={adminInput} value={form.order ?? 0} onChange={(event) => setForm({ ...form, order: Number(event.target.value) })} />
              </AdminField>
            </div>

            <div>
              <p className="mb-1.5 text-[10.5px] font-medium uppercase tracking-[0.14em] text-muted">Dropdown style</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {LAYOUTS.map((option) => {
                  const active = (form.layout ?? "auto") === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setForm({ ...form, layout: option.value })}
                      className={cn(
                        "border px-3 py-2 text-left transition-colors",
                        active ? "border-ink bg-ink text-ivory" : "border-line bg-white hover:border-ink",
                      )}
                    >
                      <span className="block text-[12px] font-medium">{option.title}</span>
                      <span className={cn("block text-[10.5px] leading-snug", active ? "text-ivory/70" : "text-muted")}>
                        {option.copy}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-1.5 text-[10.5px] text-muted">
                Tip: Women and Men look best as a <strong>Mega menu</strong> — the panel shows category photos plus a full
                list, so nothing squeezes into a narrow column.
              </p>
            </div>

            <div>
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <p className="text-[10.5px] font-medium uppercase tracking-[0.14em] text-muted">Dropdown links</p>
                <div className="flex items-center gap-1">
                  <span className="text-[10px] text-muted">Quick add:</span>
                  {(["men", "women", "both"] as const).map((side) => (
                    <button
                      key={side}
                      type="button"
                      onClick={() => {
                        const picks = categoryOptions
                          .filter((option) => option.section === side || (side === "both" && option.section === "both"))
                          .map((option) => ({ label: option.name, url: `/categories/${option.slug}` }));
                        const existing = form.children ?? [];
                        const merged = [...existing];
                        for (const pick of picks) {
                          if (!merged.some((child) => child.url === pick.url)) merged.push(pick);
                        }
                        setForm({ ...form, children: merged });
                      }}
                      className="border border-line px-1.5 py-0.5 text-[10px] uppercase tracking-[0.08em] hover:border-ink"
                    >
                      {side === "men" ? "men's" : side === "women" ? "women's" : "shared"}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, children: [] })}
                    className="border border-line px-1.5 py-0.5 text-[10px] uppercase tracking-[0.08em] text-muted hover:border-ink"
                  >
                    clear
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                {(form.children ?? []).map((child, index) => (
                  <div key={index} className="flex gap-2">
                    <input
                      className={adminInput}
                      value={child.label}
                      placeholder="Label"
                      onChange={(event) => {
                        const children = [...(form.children ?? [])];
                        children[index] = { ...child, label: event.target.value };
                        setForm({ ...form, children });
                      }}
                    />
                    <input
                      className={adminInput}
                      value={child.url}
                      placeholder="/path"
                      onChange={(event) => {
                        const children = [...(form.children ?? [])];
                        children[index] = { ...child, url: event.target.value };
                        setForm({ ...form, children });
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, children: (form.children ?? []).filter((_, i) => i !== index) })}
                      aria-label="Remove link"
                      className="shrink-0 border border-line px-2 text-muted hover:text-red-700"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setForm({ ...form, children: [...(form.children ?? []), { label: "", url: "/" }] })}
                  className="flex items-center gap-1 border border-line px-2.5 py-1 text-[10.5px] uppercase tracking-[0.1em] hover:border-ink"
                >
                  <Plus size={11} /> Add dropdown link
                </button>
              </div>
            </div>

            <div className="border border-line bg-white px-2 py-1">
              <AdminToggle checked={Boolean(form.isVisible)} onChange={(value) => setForm({ ...form, isVisible: value })} label="Visible in header" />
            </div>

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setForm(null)} className="border border-line px-4 py-2 text-[11px] uppercase tracking-[0.1em] hover:border-ink">Cancel</button>
              <button type="button" onClick={save} disabled={saving} className="flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[11px] uppercase tracking-[0.1em] text-ivory hover:bg-brown-dark disabled:opacity-60">
                {saving ? <Loader2 size={12} className="animate-spin" /> : null} Save item
              </button>
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog open={Boolean(confirm)} title="Delete menu item?" message="This link will be removed from the live header." onConfirm={remove} onCancel={() => setConfirm(null)} />
    </div>
  );
}
