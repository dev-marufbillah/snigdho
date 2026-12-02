"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminField, adminInput, AdminToggle, ConfirmDialog, MobileList, Modal } from "@/components/admin/ui";
import { slugify, cn } from "@/lib/utils";

export interface PageRow {
  _id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  isPublished: boolean;
  metaTitle: string;
  metaDescription: string;
}

const EMPTY: Partial<PageRow> = {
  title: "", slug: "", content: "", excerpt: "", isPublished: true, metaTitle: "", metaDescription: "",
};

/** Slugs that already have a dedicated storefront route. */
const KNOWN_ROUTES: Record<string, string> = {
  about: "/about",
  contact: "/contact",
  faq: "/faq",
  "shipping-policy": "/shipping-policy",
  "return-refund-policy": "/return-refund-policy",
  "privacy-policy": "/privacy-policy",
  "terms-conditions": "/terms-conditions",
};

export function PagesManager({ pages }: { pages: PageRow[] }) {
  const router = useRouter();
  const [form, setForm] = useState<Partial<PageRow> | null>(null);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState<PageRow | null>(null);

  async function save() {
    if (!form) return;
    setSaving(true);
    setErrors({});
    try {
      const isEdit = Boolean(form._id);
      const res = await fetch(`/api/admin/pages${isEdit ? `/${form._id}` : ""}`, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title ?? "",
          slug: form.slug ?? "",
          content: form.content ?? "",
          excerpt: form.excerpt ?? "",
          isPublished: form.isPublished ?? true,
          showInFooter: true,
          metaTitle: form.metaTitle ?? "",
          metaDescription: form.metaDescription ?? "",
        }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string; fieldErrors?: Record<string, string> };
      if (!json.ok) {
        if (json.fieldErrors) setErrors(json.fieldErrors);
        throw new Error(json.error ?? "Could not save the page.");
      }
      toast.success(isEdit ? "Page updated." : "Page created.");
      setForm(null);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the page.");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!confirm) return;
    const res = await fetch(`/api/admin/pages/${confirm._id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Page deleted.");
      setConfirm(null);
      router.refresh();
    } else {
      toast.error("Could not delete the page.");
    }
  }

  return (
    <div>
      <div className="mb-3 flex justify-end">
        <button
          type="button"
          onClick={() => setForm({ ...EMPTY })}
          className="flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[11px] uppercase tracking-[0.12em] text-ivory hover:bg-brown-dark"
        >
          <Plus size={13} /> New page
        </button>
      </div>

      <div className="border border-line bg-white/70">
        <MobileList
          items={pages}
          primary={(page: PageRow) => (
            <div className="min-w-0">
              <p className="truncate text-[12.5px] font-medium">{page.title}</p>
              <p className="truncate text-[10.5px] text-muted">/{page.slug}</p>
            </div>
          )}
          actions={(page: PageRow) => (
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => setForm(page)} aria-label="Edit page" className="-m-1 p-2.5 text-muted hover:text-ink">
                <Pencil size={15} />
              </button>
              <button type="button" onClick={() => setConfirm(page)} aria-label="Delete page" className="-m-1 p-2.5 text-muted hover:text-red-700">
                <Trash2 size={15} />
              </button>
            </div>
          )}
          fields={(page: PageRow) => [
            {
              label: "URL",
              value: (
                <a
                  href={KNOWN_ROUTES[page.slug] ?? `/p/${page.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-[11px] text-brown hover:underline"
                >
                  {KNOWN_ROUTES[page.slug] ?? `/p/${page.slug}`} <ExternalLink size={10} />
                </a>
              ),
            },
            {
              label: "Status",
              value: (
                <span className={cn("px-2 py-0.5 text-[9.5px] uppercase tracking-[0.1em]", page.isPublished ? "bg-emerald-50 text-emerald-800" : "bg-beige text-ink-soft")}>
                  {page.isPublished ? "Published" : "Draft"}
                </span>
              ),
            },
            { label: "SEO title", value: <span className="text-[11px] text-muted">{page.metaTitle || "—"}</span> },
          ]}
        />
        <div className="hidden overflow-x-auto sm:block">
        <table className="w-full min-w-[680px] text-left">
          <thead>
            <tr className="border-b border-line bg-[#faf8f4]">
              {["Page", "Public URL", "Status", "SEO title", ""].map((header) => (
                <th key={header} scope="col" className="px-3 py-2.5 text-[9.5px] font-medium uppercase tracking-[0.14em] text-muted">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pages.length === 0 ? (
              <tr><td colSpan={5} className="px-3 py-14 text-center text-[12.5px] text-muted">No pages yet.</td></tr>
            ) : (
              pages.map((page) => {
                const publicPath = KNOWN_ROUTES[page.slug] ?? `/p/${page.slug}`;
                return (
                  <tr key={page._id} className="border-b border-line/60 hover:bg-[#faf8f4]">
                    <td className="px-3 py-2.5">
                      <p className="text-[12.5px] font-medium">{page.title}</p>
                      <p className="text-[10.5px] text-muted">/{page.slug}</p>
                    </td>
                    <td className="px-3 py-2.5">
                      <a href={publicPath} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[11.5px] text-brown hover:underline">
                        {publicPath} <ExternalLink size={10} />
                      </a>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className={cn("px-2 py-0.5 text-[9.5px] uppercase tracking-[0.1em]", page.isPublished ? "bg-emerald-50 text-emerald-800" : "bg-beige text-ink-soft")}>
                        {page.isPublished ? "Published" : "Draft"}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-[11px] text-muted">{page.metaTitle || "—"}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex justify-end gap-1">
                        <button type="button" onClick={() => setForm(page)} aria-label="Edit page" className="-m-1 p-2.5 text-muted hover:text-ink sm:m-0 sm:p-1.5">
                          <Pencil size={13} />
                        </button>
                        <button type="button" onClick={() => setConfirm(page)} aria-label="Delete page" className="-m-1 p-2.5 text-muted hover:text-red-700 sm:m-0 sm:p-1.5">
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
        </div>
      </div>

      <Modal open={Boolean(form)} onClose={() => setForm(null)} title={form?._id ? "Edit page" : "New page"} size="lg">
        {form ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <AdminField label="Title *" error={errors.title}>
              <input
                className={adminInput}
                value={form.title ?? ""}
                onChange={(event) =>
                  setForm({ ...form, title: event.target.value, slug: form._id ? form.slug : slugify(event.target.value) })
                }
              />
            </AdminField>
            <AdminField label="Slug *" error={errors.slug} hint="Changing the slug changes the URL">
              <input className={adminInput} value={form.slug ?? ""} onChange={(event) => setForm({ ...form, slug: slugify(event.target.value) })} />
            </AdminField>
            <AdminField label="Excerpt" className="sm:col-span-2" hint="Short summary shown under the page title">
              <input className={adminInput} value={form.excerpt ?? ""} onChange={(event) => setForm({ ...form, excerpt: event.target.value })} />
            </AdminField>
            <AdminField
              label="Content *"
              className="sm:col-span-2"
              error={errors.content}
              hint="Supports ## headings, **bold**, - lists and [links](https://…). HTML is escaped for safety."
            >
              <textarea
                rows={14}
                className={`${adminInput} font-mono text-[12px] leading-relaxed`}
                value={form.content ?? ""}
                onChange={(event) => setForm({ ...form, content: event.target.value })}
              />
            </AdminField>
            <AdminField label="SEO meta title">
              <input className={adminInput} maxLength={200} value={form.metaTitle ?? ""} onChange={(event) => setForm({ ...form, metaTitle: event.target.value })} />
            </AdminField>
            <AdminField label="SEO meta description">
              <input className={adminInput} maxLength={320} value={form.metaDescription ?? ""} onChange={(event) => setForm({ ...form, metaDescription: event.target.value })} />
            </AdminField>
            <div className="border border-line bg-white px-2 py-1 sm:col-span-2">
              <AdminToggle checked={Boolean(form.isPublished)} onChange={(value) => setForm({ ...form, isPublished: value })} label="Published" />
            </div>
            <div className="sm:col-span-2 flex justify-end gap-2">
              <button type="button" onClick={() => setForm(null)} className="border border-line px-4 py-2 text-[11px] uppercase tracking-[0.1em] hover:border-ink">Cancel</button>
              <button type="button" onClick={save} disabled={saving} className="flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[11px] uppercase tracking-[0.1em] text-ivory hover:bg-brown-dark disabled:opacity-60">
                {saving ? <Loader2 size={12} className="animate-spin" /> : null} Save page
              </button>
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog open={Boolean(confirm)} title="Delete page?" message={`“${confirm?.title}” will no longer be reachable on the storefront.`} onConfirm={remove} onCancel={() => setConfirm(null)} />
    </div>
  );
}
