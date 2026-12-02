"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { AdminField, adminInput, AdminToggle } from "@/components/admin/ui";

export interface FooterValues {
  description: string;
  columns: { title: string; links: { label: string; url: string }[] }[];
  socials: { platform: string; url: string }[];
  contact: { phone: string; email: string; address: string };
  copyright: string;
  paymentNote: string;
  showNewsletter: boolean;
}

export function FooterManager({ initial }: { initial: FooterValues }) {
  const router = useRouter();
  const [form, setForm] = useState<FooterValues>(initial);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/footer", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!json.ok) throw new Error(json.error ?? "Could not save the footer.");
      toast.success("Footer updated.");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the footer.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
      <div className="space-y-4">
        <div className="border border-line bg-white/70 p-4">
          <AdminField label="Footer description">
            <textarea rows={3} className={adminInput} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
          </AdminField>
        </div>

        <div className="border border-line bg-white/70 p-4">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[10.5px] font-medium uppercase tracking-[0.14em] text-muted">Link columns</p>
            <button
              type="button"
              onClick={() => setForm({ ...form, columns: [...form.columns, { title: "New column", links: [] }] })}
              className="flex items-center gap-1 border border-line px-2 py-1 text-[10px] uppercase tracking-[0.1em] hover:border-ink"
            >
              <Plus size={10} /> Column
            </button>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {form.columns.map((column, columnIndex) => (
              <div key={columnIndex} className="border border-line p-3">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    className={adminInput}
                    value={column.title}
                    onChange={(event) => {
                      const columns = [...form.columns];
                      columns[columnIndex] = { ...column, title: event.target.value };
                      setForm({ ...form, columns });
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, columns: form.columns.filter((_, i) => i !== columnIndex) })}
                    aria-label="Remove column"
                    className="shrink-0 border border-line px-2 text-muted hover:text-red-700"
                  >
                    <X size={12} />
                  </button>
                </div>
                <div className="mt-2 space-y-1.5">
                  {column.links.map((link, linkIndex) => (
                    <div key={linkIndex} className="flex gap-1.5">
                      <input
                        className={`${adminInput} py-1 text-[11.5px]`}
                        value={link.label}
                        placeholder="Label"
                        onChange={(event) => {
                          const columns = [...form.columns];
                          const links = [...column.links];
                          links[linkIndex] = { ...link, label: event.target.value };
                          columns[columnIndex] = { ...column, links };
                          setForm({ ...form, columns });
                        }}
                      />
                      <input
                        className={`${adminInput} py-1 text-[11.5px]`}
                        value={link.url}
                        placeholder="/path"
                        onChange={(event) => {
                          const columns = [...form.columns];
                          const links = [...column.links];
                          links[linkIndex] = { ...link, url: event.target.value };
                          columns[columnIndex] = { ...column, links };
                          setForm({ ...form, columns });
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const columns = [...form.columns];
                          columns[columnIndex] = { ...column, links: column.links.filter((_, i) => i !== linkIndex) };
                          setForm({ ...form, columns });
                        }}
                        aria-label="Remove link"
                        className="shrink-0 text-muted hover:text-red-700"
                      >
                        <X size={11} />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      const columns = [...form.columns];
                      columns[columnIndex] = { ...column, links: [...column.links, { label: "", url: "/" }] };
                      setForm({ ...form, columns });
                    }}
                    className="text-[10px] uppercase tracking-[0.1em] text-brown hover:underline"
                  >
                    + Add link
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="border border-line bg-white/70 p-4">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[10.5px] font-medium uppercase tracking-[0.14em] text-muted">Social links</p>
            <button
              type="button"
              onClick={() => setForm({ ...form, socials: [...form.socials, { platform: "instagram", url: "" }] })}
              className="flex items-center gap-1 border border-line px-2 py-1 text-[10px] uppercase tracking-[0.1em] hover:border-ink"
            >
              <Plus size={10} /> Social
            </button>
          </div>
          <div className="space-y-2">
            {form.socials.map((social, index) => (
              <div key={index} className="flex gap-2">
                <select
                  className={`${adminInput} w-32`}
                  value={social.platform}
                  onChange={(event) => {
                    const socials = [...form.socials];
                    socials[index] = { ...social, platform: event.target.value };
                    setForm({ ...form, socials });
                  }}
                >
                  {["facebook", "instagram", "youtube", "tiktok"].map((platform) => (
                    <option key={platform} value={platform}>{platform}</option>
                  ))}
                </select>
                <input
                  className={adminInput}
                  value={social.url}
                  placeholder="https://…"
                  onChange={(event) => {
                    const socials = [...form.socials];
                    socials[index] = { ...social, url: event.target.value };
                    setForm({ ...form, socials });
                  }}
                />
                <button
                  type="button"
                  onClick={() => setForm({ ...form, socials: form.socials.filter((_, i) => i !== index) })}
                  aria-label="Remove social"
                  className="shrink-0 border border-line px-2 text-muted hover:text-red-700"
                >
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <aside className="space-y-4">
        <div className="border border-line bg-white/70 p-4">
          <p className="mb-2 text-[10.5px] font-medium uppercase tracking-[0.14em] text-muted">Contact information</p>
          <div className="space-y-2">
            <AdminField label="Phone">
              <input className={adminInput} value={form.contact.phone} onChange={(event) => setForm({ ...form, contact: { ...form.contact, phone: event.target.value } })} />
            </AdminField>
            <AdminField label="Email">
              <input className={adminInput} value={form.contact.email} onChange={(event) => setForm({ ...form, contact: { ...form.contact, email: event.target.value } })} />
            </AdminField>
            <AdminField label="Address">
              <textarea rows={2} className={adminInput} value={form.contact.address} onChange={(event) => setForm({ ...form, contact: { ...form.contact, address: event.target.value } })} />
            </AdminField>
          </div>
        </div>

        <div className="border border-line bg-white/70 p-4">
          <AdminField label="Copyright text">
            <input className={adminInput} value={form.copyright} onChange={(event) => setForm({ ...form, copyright: event.target.value })} />
          </AdminField>
          <div className="mt-2">
            <AdminField label="Payment note" hint="Shown bottom-right of the footer">
              <input className={adminInput} value={form.paymentNote} onChange={(event) => setForm({ ...form, paymentNote: event.target.value })} />
            </AdminField>
          </div>
          <div className="mt-2 border border-line bg-white px-2 py-1">
            <AdminToggle checked={form.showNewsletter} onChange={(value) => setForm({ ...form, showNewsletter: value })} label="Show newsletter block" />
          </div>
        </div>

        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="flex w-full items-center justify-center gap-1.5 rounded-full bg-ink py-2.5 text-[11px] uppercase tracking-[0.12em] text-ivory hover:bg-brown-dark disabled:opacity-60"
        >
          {saving ? <Loader2 size={12} className="animate-spin" /> : null} Save footer
        </button>
      </aside>
    </div>
  );
}
