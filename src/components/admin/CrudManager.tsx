"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminField, adminInput, AdminToggle, ConfirmDialog, Modal } from "@/components/admin/ui";
import { cn } from "@/lib/utils";

export interface CrudField {
  name: string;
  label: string;
  type: "text" | "textarea" | "number" | "toggle" | "select" | "color" | "date";
  placeholder?: string;
  hint?: string;
  options?: { value: string; label: string }[];
  required?: boolean;
  half?: boolean;
}

export interface CrudItem {
  _id: string;
  [key: string]: unknown;
}

/**
 * Generic admin CRUD manager: list + create/edit modal + delete confirmation,
 * wired to a REST endpoint that follows the createCrud contract.
 * Used by categories, collections, coupons, hero slides, banners, testimonials,
 * nav items, pages and admin users.
 */
export function CrudManager({
  title,
  endpoint,
  fields,
  emptyValues,
  renderRow,
  headers,
  searchable = true,
  addLabel = "Add new",
  emptyMessage = "Nothing here yet.",
  deleteWarning = "This will be permanently removed.",
  onChanged,
  listEndpoint,
}: {
  title: string;
  endpoint: string;
  fields: CrudField[];
  emptyValues: Record<string, unknown>;
  renderRow: (item: CrudItem, actions: { edit: () => void; remove: () => void }) => ReactNode;
  headers: string[];
  searchable?: boolean;
  addLabel?: string;
  emptyMessage?: string;
  deleteWarning?: string;
  onChanged?: () => void;
  listEndpoint?: string;
}) {
  const router = useRouter();
  const [items, setItems] = useState<CrudItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<CrudItem | null>(null);
  const [form, setForm] = useState<Record<string, unknown>>(emptyValues);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState<CrudItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch(`${listEndpoint ?? endpoint}?limit=100`, { cache: "no-store" })
      .then((res) => res.json())
      .then((json: { ok: boolean; data?: { items: CrudItem[] }; error?: string }) => {
        if (cancelled) return;
        if (json.ok && json.data) setItems(json.data.items);
        else toast.error(json.error ?? "Could not load records.");
      })
      .catch(() => {
        if (!cancelled) toast.error("Could not load records.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [endpoint, listEndpoint, refreshKey]);

  function reload() {
    setRefreshKey((key) => key + 1);
    router.refresh();
    onChanged?.();
  }

  function startCreate() {
    setEditing(null);
    setForm({ ...emptyValues });
    setErrors({});
    setOpen(true);
  }

  function startEdit(item: CrudItem) {
    setEditing(item);
    const values: Record<string, unknown> = { ...emptyValues };
    for (const field of fields) {
      const value = item[field.name];
      values[field.name] = value ?? emptyValues[field.name] ?? "";
    }
    setForm(values);
    setErrors({});
    setOpen(true);
  }

  async function save() {
    setSaving(true);
    setErrors({});
    try {
      const payload: Record<string, unknown> = {};
      for (const field of fields) {
        const value = form[field.name];
        payload[field.name] = field.type === "number" ? Number(value || 0) : value;
      }
      const res = await fetch(editing ? `${endpoint}/${editing._id}` : endpoint, {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { ok: boolean; error?: string; fieldErrors?: Record<string, string> };
      if (!json.ok) {
        if (json.fieldErrors) setErrors(json.fieldErrors);
        throw new Error(json.error ?? "Could not save.");
      }
      toast.success(editing ? "Changes saved." : "Created successfully.");
      setOpen(false);
      reload();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!confirm) return;
    setBusy(true);
    try {
      const res = await fetch(`${endpoint}/${confirm._id}`, { method: "DELETE" });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!json.ok) throw new Error(json.error ?? "Could not delete.");
      toast.success("Deleted.");
      setConfirm(null);
      reload();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete.");
    } finally {
      setBusy(false);
    }
  }

  const visible = query
    ? items.filter((item) =>
        Object.values(item).some(
          (value) => typeof value === "string" && value.toLowerCase().includes(query.toLowerCase()),
        ),
      )
    : items;

  return (
    <div className="border border-line bg-white/70">
      <div className="flex flex-wrap items-center gap-3 border-b border-line p-3">
        <h2 className="text-[13px] font-medium">{title}</h2>
        <div className="ml-auto flex items-center gap-2">
          {searchable ? (
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search…"
              aria-label="Search records"
              className="w-40 border border-line bg-white px-2.5 py-1.5 text-[11.5px] outline-none focus:border-brown"
            />
          ) : null}
          <button
            type="button"
            onClick={startCreate}
            className="flex items-center gap-1 rounded-full bg-ink px-3 py-1.5 text-[10.5px] uppercase tracking-[0.1em] text-ivory hover:bg-brown-dark"
          >
            <Plus size={11} /> {addLabel}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-14 text-[12px] text-muted">
          <Loader2 size={14} className="animate-spin" /> Loading…
        </div>
      ) : visible.length === 0 ? (
        <p className="py-14 text-center text-[12.5px] text-muted">{emptyMessage}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left">
            <thead>
              <tr className="border-b border-line bg-[#faf8f4]">
                {headers.map((header) => (
                  <th key={header} scope="col" className="px-3 py-2.5 text-[9.5px] font-medium uppercase tracking-[0.14em] text-muted">
                    {header}
                  </th>
                ))}
                <th className="px-3 py-2.5 text-right text-[9.5px] font-medium uppercase tracking-[0.14em] text-muted">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.map((item) => (
                <tr key={item._id} className="border-b border-line/60 hover:bg-[#faf8f4]">
                  {renderRow(item, { edit: () => startEdit(item), remove: () => setConfirm(item) })}
                  <td className="px-3 py-2.5">
                    <div className="flex items-center justify-end gap-1">
                      <button type="button" onClick={() => startEdit(item)} aria-label="Edit" className="-m-1 p-2.5 text-muted hover:text-ink sm:m-0 sm:p-1.5">
                        <Pencil size={13} />
                      </button>
                      <button type="button" onClick={() => setConfirm(item)} aria-label="Delete" className="-m-1 p-2.5 text-muted hover:text-red-700 sm:m-0 sm:p-1.5">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? `Edit ${title.replace(/s$/, "").toLowerCase()}` : `New ${title.replace(/s$/, "").toLowerCase()}`}
        description={editing ? "Update the details and save." : "Fill in the details to create a new record."}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {fields.map((field) => (
            <AdminField
              key={field.name}
              label={field.label + (field.required ? " *" : "")}
              error={errors[field.name]}
              hint={field.hint}
              className={cn(field.half ? "" : "sm:col-span-2")}
            >
              {field.type === "textarea" ? (
                <textarea
                  rows={4}
                  className={adminInput}
                  placeholder={field.placeholder}
                  value={String(form[field.name] ?? "")}
                  onChange={(event) => setForm({ ...form, [field.name]: event.target.value })}
                />
              ) : field.type === "toggle" ? (
                <div className="border border-line bg-white px-2 py-1">
                  <AdminToggle
                    checked={Boolean(form[field.name])}
                    onChange={(value) => setForm({ ...form, [field.name]: value })}
                    label={field.label}
                  />
                </div>
              ) : field.type === "select" ? (
                <select
                  className={adminInput}
                  value={String(form[field.name] ?? "")}
                  onChange={(event) => setForm({ ...form, [field.name]: event.target.value })}
                >
                  <option value="">Select…</option>
                  {field.options?.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              ) : field.type === "color" ? (
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={String(form[field.name] ?? "#000000")}
                    onChange={(event) => setForm({ ...form, [field.name]: event.target.value })}
                    aria-label={field.label}
                    className="h-9 w-12 border border-line bg-white"
                  />
                  <input
                    className={adminInput}
                    value={String(form[field.name] ?? "")}
                    onChange={(event) => setForm({ ...form, [field.name]: event.target.value })}
                  />
                </div>
              ) : (
                <input
                  type={field.type === "number" ? "number" : field.type === "date" ? "date" : "text"}
                  className={adminInput}
                  placeholder={field.placeholder}
                  value={String(form[field.name] ?? "")}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      [field.name]: field.type === "number" ? event.target.value : event.target.value,
                    })
                  }
                />
              )}
            </AdminField>
          ))}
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
            {editing ? "Save changes" : "Create"}
          </button>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirm)}
        title="Delete record?"
        message={deleteWarning}
        onConfirm={remove}
        onCancel={() => setConfirm(null)}
        loading={busy}
      />
    </div>
  );
}
