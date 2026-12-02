"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { AdminField, adminInput, ConfirmDialog, Modal } from "@/components/admin/ui";
import { cn } from "@/lib/utils";

interface TestimonialRow {
  _id: string;
  name: string;
  location?: string;
  quote: string;
  rating: number;
  order: number;
  isActive: boolean;
}

const EMPTY = { name: "", location: "", quote: "", rating: 5, order: 0, isActive: true };

export function TestimonialsManager() {
  const router = useRouter();
  const [refreshKey, setRefreshKey] = useState(0);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<TestimonialRow | null>(null);
  const [form, setForm] = useState({ ...EMPTY });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState<TestimonialRow | null>(null);

  function reload() {
    setRefreshKey((key) => key + 1);
    router.refresh();
  }

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY });
    setErrors({});
    setOpen(true);
  }

  function openEdit(row: TestimonialRow) {
    setEditing(row);
    setForm({
      name: row.name,
      location: row.location ?? "",
      quote: row.quote,
      rating: row.rating,
      order: row.order,
      isActive: row.isActive,
    });
    setErrors({});
    setOpen(true);
  }

  async function save() {
    setSaving(true);
    setErrors({});
    try {
      const res = await fetch(
        editing ? `/api/admin/testimonials/${editing._id}` : "/api/admin/testimonials",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        },
      );
      const json = (await res.json()) as { ok: boolean; error?: string; fieldErrors?: Record<string, string> };
      if (!json.ok) {
        if (json.fieldErrors) setErrors(json.fieldErrors);
        throw new Error(json.error ?? "Could not save the testimonial.");
      }
      toast.success(editing ? "Testimonial updated." : "Testimonial added.");
      setOpen(false);
      reload();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the testimonial.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(row: TestimonialRow) {
    const res = await fetch(`/api/admin/testimonials/${row._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !row.isActive }),
    });
    if (res.ok) {
      toast.success(row.isActive ? "Hidden from the homepage." : "Shown on the homepage.");
      reload();
    } else {
      toast.error("Could not update the testimonial.");
    }
  }

  async function remove() {
    if (!confirm) return;
    const res = await fetch(`/api/admin/testimonials/${confirm._id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Testimonial deleted.");
      setConfirm(null);
      reload();
    } else {
      toast.error("Could not delete the testimonial.");
    }
  }

  const columns: Column<TestimonialRow>[] = [
    {
      header: "Customer",
      cell: (row) => (
        <div>
          <p className="text-[12.5px] font-medium">{row.name}</p>
          {row.location ? <p className="text-[10.5px] text-muted">{row.location}</p> : null}
        </div>
      ),
    },
    {
      header: "Quote",
      mobileBlock: true,
      cell: (row) => <p className="max-w-md text-[12px] leading-relaxed text-ink-soft">{row.quote}</p>,
    },
    {
      header: "Rating",
      cell: (row) => (
        <span className="flex items-center gap-0.5" aria-label={`${row.rating} out of 5`}>
          {Array.from({ length: 5 }).map((_, index) => (
            <Star
              key={index}
              size={11}
              className={index < row.rating ? "fill-brown text-brown" : "text-line"}
            />
          ))}
        </span>
      ),
    },
    { header: "Order", cell: (row) => <span className="text-[11.5px] text-muted">{row.order}</span> },
    {
      header: "Status",
      cell: (row) => (
        <button
          type="button"
          onClick={() => toggleActive(row)}
          className={cn(
            "px-2 py-0.5 text-[9.5px] uppercase tracking-[0.1em]",
            row.isActive ? "bg-emerald-50 text-emerald-800" : "bg-beige text-ink-soft",
          )}
        >
          {row.isActive ? "Visible" : "Hidden"}
        </button>
      ),
    },
    {
      header: "",
      className: "text-right",
      cell: (row) => (
        <span className="flex items-center justify-end gap-3">
          <button type="button" onClick={() => openEdit(row)} aria-label={`Edit ${row.name}`} className="text-muted hover:text-ink">
            <Pencil size={13} />
          </button>
          <button type="button" onClick={() => setConfirm(row)} aria-label={`Delete ${row.name}`} className="text-muted hover:text-red-700">
            <Trash2 size={13} />
          </button>
        </span>
      ),
    },
  ];

  return (
    <div>
      <div className="mb-3 flex justify-end">
        <button
          type="button"
          onClick={openCreate}
          className="flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[11px] uppercase tracking-[0.12em] text-ivory hover:bg-brown-dark"
        >
          <Plus size={13} /> Add testimonial
        </button>
      </div>

      <DataTable<TestimonialRow>
        endpoint="/api/admin/testimonials"
        columns={columns}
        searchPlaceholder="Search by name or quote…"
        refreshKey={refreshKey}
        emptyMessage="No testimonials yet — add the first customer quote."
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Edit testimonial" : "Add testimonial"}
        description="Short, specific quotes read better than long ones. 1–3 sentences is ideal."
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <AdminField label="Customer name *" error={errors.name}>
            <input className={adminInput} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
          </AdminField>
          <AdminField label="Location" hint="e.g. Gulshan, Dhaka">
            <input className={adminInput} value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} />
          </AdminField>
          <AdminField label="Quote *" className="sm:col-span-2" error={errors.quote}>
            <textarea rows={3} className={adminInput} maxLength={600} value={form.quote} onChange={(event) => setForm({ ...form, quote: event.target.value })} />
          </AdminField>
          <AdminField label="Rating">
            <select
              className={adminInput}
              value={form.rating}
              onChange={(event) => setForm({ ...form, rating: Number(event.target.value) })}
            >
              {[5, 4, 3, 2, 1].map((value) => (
                <option key={value} value={value}>{value} star{value === 1 ? "" : "s"}</option>
              ))}
            </select>
          </AdminField>
          <AdminField label="Display order" hint="Lower numbers appear first">
            <input
              type="number"
              min={0}
              className={adminInput}
              value={form.order}
              onChange={(event) => setForm({ ...form, order: Number(event.target.value) })}
            />
          </AdminField>
          <label className="flex items-center gap-2 text-[12px] sm:col-span-2">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(event) => setForm({ ...form, isActive: event.target.checked })}
              className="h-3.5 w-3.5 accent-[#5b4030]"
            />
            Show on the homepage
          </label>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={() => setOpen(false)} className="border border-line px-4 py-2 text-[11px] uppercase tracking-[0.1em] hover:border-ink">
            Cancel
          </button>
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[11px] uppercase tracking-[0.1em] text-ivory hover:bg-brown-dark disabled:opacity-60"
          >
            {saving ? <Loader2 size={12} className="animate-spin" /> : null}
            {editing ? "Save changes" : "Add testimonial"}
          </button>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirm)}
        title="Delete testimonial?"
        message={`"${confirm?.quote.slice(0, 60) ?? ""}…" will be removed from the homepage.`}
        onConfirm={remove}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}
