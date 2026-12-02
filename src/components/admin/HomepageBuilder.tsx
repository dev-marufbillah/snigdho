"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Eye, EyeOff, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { AdminField, adminInput, AdminToggle, ConfirmDialog, Modal } from "@/components/admin/ui";
import { cn } from "@/lib/utils";

export interface HeroSlideRow {
  _id: string;
  eyebrow: string;
  heading: string;
  description: string;
  buttonText: string;
  buttonUrl: string;
  desktopImage: string;
  mobileImage: string;
  order: number;
  isActive: boolean;
}

export interface SectionRow {
  _id: string;
  type: string;
  title: string;
  subtitle: string;
  limit: number;
  order: number;
  isActive: boolean;
  /** Category ids picked by hand. Empty = every active category, in their own order. */
  categories: string[];
}

export interface CategoryOption {
  _id: string;
  name: string;
  image: string;
  isActive: boolean;
  productCount: number;
}

const SECTION_TYPES = [
  { value: "featured_categories", label: "Featured categories" },
  { value: "new_arrivals", label: "New arrivals" },
  { value: "banner", label: "Promotional banner" },
  { value: "best_sellers", label: "Best sellers" },
  { value: "featured_collections", label: "Featured collections" },
  { value: "special_offers", label: "Special offers" },
  { value: "testimonials", label: "Testimonials" },
  { value: "newsletter", label: "Newsletter" },
];

export function HomepageBuilder({
  slides,
  sections,
  categoryOptions = [],
}: {
  slides: HeroSlideRow[];
  sections: SectionRow[];
  categoryOptions?: CategoryOption[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"hero" | "sections">("hero");

  /* ── Hero slides ── */
  const [slideForm, setSlideForm] = useState<Partial<HeroSlideRow> | null>(null);
  const [savingSlide, setSavingSlide] = useState(false);
  const [deleteSlide, setDeleteSlide] = useState<HeroSlideRow | null>(null);

  async function saveSlide() {
    if (!slideForm) return;
    if (!slideForm.desktopImage) {
      toast.error("Upload a desktop image for the slide.");
      return;
    }
    setSavingSlide(true);
    try {
      const isEdit = Boolean(slideForm._id);
      const res = await fetch(`/api/admin/hero-slides${isEdit ? `/${slideForm._id}` : ""}`, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eyebrow: slideForm.eyebrow ?? "",
          heading: slideForm.heading ?? "",
          description: slideForm.description ?? "",
          buttonText: slideForm.buttonText ?? "Shop Collection",
          buttonUrl: slideForm.buttonUrl ?? "/shop",
          desktopImage: slideForm.desktopImage,
          mobileImage: slideForm.mobileImage ?? "",
          align: "right",
          order: Number(slideForm.order ?? slides.length + 1),
          isActive: slideForm.isActive ?? true,
        }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!json.ok) throw new Error(json.error ?? "Could not save the slide.");
      toast.success(isEdit ? "Slide updated." : "Slide added.");
      setSlideForm(null);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the slide.");
    } finally {
      setSavingSlide(false);
    }
  }

  async function removeSlide() {
    if (!deleteSlide) return;
    const res = await fetch(`/api/admin/hero-slides/${deleteSlide._id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Slide deleted.");
      setDeleteSlide(null);
      router.refresh();
    } else {
      toast.error("Could not delete the slide.");
    }
  }

  async function toggleSlide(slide: HeroSlideRow) {
    const res = await fetch(`/api/admin/hero-slides/${slide._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !slide.isActive }),
    });
    if (res.ok) router.refresh();
    else toast.error("Could not update the slide.");
  }

  /* ── Sections ── */
  const [sectionForm, setSectionForm] = useState<Partial<SectionRow> | null>(null);
  const [savingSection, setSavingSection] = useState(false);
  const [deleteSection, setDeleteSection] = useState<SectionRow | null>(null);

  async function saveSection() {
    if (!sectionForm) return;
    setSavingSection(true);
    try {
      const isEdit = Boolean(sectionForm._id);
      const res = await fetch(`/api/admin/homepage-sections${isEdit ? `/${sectionForm._id}` : ""}`, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: sectionForm.type,
          title: sectionForm.title ?? "",
          subtitle: sectionForm.subtitle ?? "",
          limit: Number(sectionForm.limit ?? 8),
          order: Number(sectionForm.order ?? sections.length + 1),
          isActive: sectionForm.isActive ?? true,
          categories: sectionForm.categories ?? [],
        }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!json.ok) throw new Error(json.error ?? "Could not save the section.");
      toast.success(isEdit ? "Section updated." : "Section added.");
      setSectionForm(null);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the section.");
    } finally {
      setSavingSection(false);
    }
  }

  async function moveSection(section: SectionRow, direction: -1 | 1) {
    const sorted = [...sections].sort((a, b) => a.order - b.order);
    const index = sorted.findIndex((item) => item._id === section._id);
    const target = sorted[index + direction];
    if (!target) return;
    await Promise.all([
      fetch(`/api/admin/homepage-sections/${section._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order: target.order }),
      }),
      fetch(`/api/admin/homepage-sections/${target._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order: section.order }),
      }),
    ]);
    router.refresh();
  }

  async function toggleSection(section: SectionRow) {
    const res = await fetch(`/api/admin/homepage-sections/${section._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !section.isActive }),
    });
    if (res.ok) router.refresh();
    else toast.error("Could not update the section.");
  }

  async function removeSection() {
    if (!deleteSection) return;
    const res = await fetch(`/api/admin/homepage-sections/${deleteSection._id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Section removed.");
      setDeleteSection(null);
      router.refresh();
    } else {
      toast.error("Could not remove the section.");
    }
  }

  return (
    <div>
      <div className="mb-4 flex gap-1 border-b border-line">
        {([["hero", `Hero slides (${slides.length})`], ["sections", `Sections (${sections.length})`]] as const).map(
          ([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={cn(
                "-mb-px border-b-2 px-3.5 py-2 text-[11.5px] uppercase tracking-[0.1em] transition-colors",
                tab === key ? "border-brown text-ink" : "border-transparent text-muted hover:text-ink",
              )}
            >
              {label}
            </button>
          ),
        )}
      </div>

      {tab === "hero" ? (
        <div>
          <div className="mb-3 flex justify-end">
            <button
              type="button"
              onClick={() => setSlideForm({ order: slides.length + 1, isActive: true, buttonText: "Shop Collection", buttonUrl: "/shop" })}
              className="flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[11px] uppercase tracking-[0.12em] text-ivory hover:bg-brown-dark"
            >
              <Plus size={13} /> Add slide
            </button>
          </div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {slides.length === 0 ? (
              <p className="col-span-full border border-dashed border-line py-14 text-center text-[12.5px] text-muted">
                No hero slides — the storefront uses its built-in default hero.
              </p>
            ) : (
              slides.map((slide) => (
                <div key={slide._id} className="border border-line bg-white/70">
                  <div
                    className="relative h-40 bg-beige bg-cover bg-center"
                    style={{ backgroundImage: `url(${slide.desktopImage})` }}
                  >
                    <span className="absolute left-2 top-2 bg-ink/80 px-1.5 py-0.5 text-[9px] uppercase tracking-[0.1em] text-ivory">
                      #{slide.order}
                    </span>
                    {!slide.isActive ? (
                      <span className="absolute right-2 top-2 bg-amber-100 px-1.5 py-0.5 text-[9px] uppercase tracking-[0.1em] text-amber-900">
                        Hidden
                      </span>
                    ) : null}
                  </div>
                  <div className="p-3">
                    <p className="text-[9.5px] uppercase tracking-[0.14em] text-muted">{slide.eyebrow}</p>
                    <p className="mt-1 line-clamp-2 whitespace-pre-line font-serif text-[15px] leading-tight">
                      {slide.heading}
                    </p>
                    <p className="mt-1 line-clamp-2 text-[11px] text-muted">{slide.description}</p>
                    <div className="mt-3 flex items-center justify-between border-t border-line pt-2">
                      <div className="flex gap-1">
                        <button type="button" onClick={() => setSlideForm(slide)} className="px-1.5 py-1 text-[10px] uppercase tracking-[0.1em] text-brown hover:underline">
                          Edit
                        </button>
                        <button type="button" onClick={() => toggleSlide(slide)} aria-label="Toggle visibility" className="p-1 text-muted hover:text-ink">
                          {slide.isActive ? <Eye size={12} /> : <EyeOff size={12} />}
                        </button>
                        <button type="button" onClick={() => setDeleteSlide(slide)} aria-label="Delete slide" className="-m-1 p-2.5 text-muted hover:text-red-700 sm:m-0 sm:p-1">
                          <Trash2 size={12} />
                        </button>
                      </div>
                      <span className="text-[10px] text-muted">{slide.buttonText}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <div>
          <div className="mb-3 flex justify-end">
            <button
              type="button"
              onClick={() => setSectionForm({ type: "new_arrivals", limit: 8, order: sections.length + 1, isActive: true })}
              className="flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[11px] uppercase tracking-[0.12em] text-ivory hover:bg-brown-dark"
            >
              <Plus size={13} /> Add section
            </button>
          </div>
          <div className="border border-line bg-white/70">
            {[...sections].sort((a, b) => a.order - b.order).map((section, index, list) => (
              <div key={section._id} className="flex flex-wrap items-center gap-3 border-b border-line/70 px-3 py-2.5 last:border-b-0">
                <div className="flex flex-col">
                  <button
                    type="button"
                    onClick={() => moveSection(section, -1)}
                    disabled={index === 0}
                    aria-label="Move up"
                    className="text-muted hover:text-ink disabled:opacity-25"
                  >
                    <ArrowUp size={11} />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSection(section, 1)}
                    disabled={index === list.length - 1}
                    aria-label="Move down"
                    className="text-muted hover:text-ink disabled:opacity-25"
                  >
                    <ArrowDown size={11} />
                  </button>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-medium">{section.title || SECTION_TYPES.find((t) => t.value === section.type)?.label}</p>
                  <p className="text-[10.5px] text-muted">
                    {SECTION_TYPES.find((t) => t.value === section.type)?.label} · limit {section.limit}
                    {section.type === "featured_categories"
                      ? ` · ${section.categories.length ? `${section.categories.length} picked` : "all categories"}`
                      : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleSection(section)}
                  className={cn(
                    "px-2 py-0.5 text-[9.5px] uppercase tracking-[0.1em]",
                    section.isActive ? "bg-emerald-50 text-emerald-800" : "bg-beige text-ink-soft",
                  )}
                >
                  {section.isActive ? "Visible" : "Hidden"}
                </button>
                <div className="flex gap-1">
                  <button type="button" onClick={() => setSectionForm(section)} className="px-1.5 py-1 text-[10px] uppercase tracking-[0.1em] text-brown hover:underline">
                    Edit
                  </button>
                  <button type="button" onClick={() => setDeleteSection(section)} aria-label="Remove section" className="-m-1 p-2.5 text-muted hover:text-red-700 sm:m-0 sm:p-1">
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[10.5px] text-muted">
            Sections render in this order below the full-screen hero. The hero itself is never replaced.
          </p>
        </div>
      )}

      {/* Slide modal */}
      <Modal
        open={Boolean(slideForm)}
        onClose={() => setSlideForm(null)}
        title={slideForm?._id ? "Edit hero slide" : "New hero slide"}
        description="This controls the first screen of the homepage."
        size="lg"
      >
        {slideForm ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <AdminField label="Eyebrow label">
              <input className={adminInput} value={slideForm.eyebrow ?? ""} onChange={(event) => setSlideForm({ ...slideForm, eyebrow: event.target.value })} placeholder="Winter Collection 2026" />
            </AdminField>
            <AdminField label="Display order">
              <input type="number" min={0} className={adminInput} value={slideForm.order ?? 0} onChange={(event) => setSlideForm({ ...slideForm, order: Number(event.target.value) })} />
            </AdminField>
            <AdminField label="Heading *" className="sm:col-span-2" hint="Use line breaks to control the serif line wrapping.">
              <textarea rows={3} className={adminInput} value={slideForm.heading ?? ""} onChange={(event) => setSlideForm({ ...slideForm, heading: event.target.value })} placeholder={"Elegance\nin Every\nLayer"} />
            </AdminField>
            <AdminField label="Description" className="sm:col-span-2">
              <textarea rows={2} className={adminInput} value={slideForm.description ?? ""} onChange={(event) => setSlideForm({ ...slideForm, description: event.target.value })} />
            </AdminField>
            <AdminField label="Button text">
              <input className={adminInput} value={slideForm.buttonText ?? ""} onChange={(event) => setSlideForm({ ...slideForm, buttonText: event.target.value })} />
            </AdminField>
            <AdminField label="Button URL">
              <input className={adminInput} value={slideForm.buttonUrl ?? ""} onChange={(event) => setSlideForm({ ...slideForm, buttonUrl: event.target.value })} placeholder="/shop" />
            </AdminField>
            <AdminField label="Desktop image *" className="sm:col-span-2">
              <ImageUploader
                images={slideForm.desktopImage ? [slideForm.desktopImage] : []}
                onChange={(images) => setSlideForm({ ...slideForm, desktopImage: images[0] ?? "" })}
                folder="hero"
                single
                max={1}
              />
            </AdminField>
            <AdminField label="Mobile image (optional)" className="sm:col-span-2">
              <ImageUploader
                images={slideForm.mobileImage ? [slideForm.mobileImage] : []}
                onChange={(images) => setSlideForm({ ...slideForm, mobileImage: images[0] ?? "" })}
                folder="hero"
                single
                max={1}
              />
            </AdminField>
            <div className="border border-line bg-white px-2 py-1 sm:col-span-2">
              <AdminToggle checked={Boolean(slideForm.isActive)} onChange={(value) => setSlideForm({ ...slideForm, isActive: value })} label="Slide visible" />
            </div>
            <div className="sm:col-span-2 flex justify-end gap-2">
              <button type="button" onClick={() => setSlideForm(null)} className="border border-line px-4 py-2 text-[11px] uppercase tracking-[0.1em] hover:border-ink">
                Cancel
              </button>
              <button
                type="button"
                onClick={saveSlide}
                disabled={savingSlide}
                className="flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[11px] uppercase tracking-[0.1em] text-ivory hover:bg-brown-dark disabled:opacity-60"
              >
                {savingSlide ? <Loader2 size={12} className="animate-spin" /> : null}
                Save slide
              </button>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Section modal */}
      <Modal
        open={Boolean(sectionForm)}
        onClose={() => setSectionForm(null)}
        title={sectionForm?._id ? "Edit section" : "Add section"}
        description="Sections are rendered in order beneath the hero."
      >
        {sectionForm ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <AdminField label="Section type *" className="sm:col-span-2">
              <select
                className={adminInput}
                value={sectionForm.type ?? ""}
                onChange={(event) => setSectionForm({ ...sectionForm, type: event.target.value })}
              >
                {SECTION_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>{type.label}</option>
                ))}
              </select>
            </AdminField>
            <AdminField label="Heading">
              <input className={adminInput} value={sectionForm.title ?? ""} onChange={(event) => setSectionForm({ ...sectionForm, title: event.target.value })} />
            </AdminField>
            <AdminField label="Eyebrow / subtitle">
              <input className={adminInput} value={sectionForm.subtitle ?? ""} onChange={(event) => setSectionForm({ ...sectionForm, subtitle: event.target.value })} />
            </AdminField>
            {sectionForm.type === "featured_categories" ? (
              <>
                <AdminField label="Product / item limit" hint="How many tiles show before “View all”">
                  <input
                    type="number"
                    min={1}
                    max={24}
                    className={adminInput}
                    value={sectionForm.limit ?? 6}
                    onChange={(event) => setSectionForm({ ...sectionForm, limit: Number(event.target.value) })}
                  />
                </AdminField>
                <div className="sm:col-span-2">
                  <p className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-medium uppercase tracking-[0.14em] text-muted">
                    <span>
                      Which categories show ·{" "}
                      <span className="normal-case tracking-normal text-ink-soft">
                        {sectionForm.categories?.length
                          ? `${sectionForm.categories.length} picked`
                          : "all active categories"}
                      </span>
                    </span>
                    <Link
                      href="/admin/categories"
                      target="_blank"
                      className="normal-case tracking-normal text-brown hover:underline"
                    >
                      + Add a new category
                    </Link>
                  </p>
                  <div className="max-h-60 space-y-1 overflow-y-auto border border-line bg-white p-2">
                    {categoryOptions.length === 0 ? (
                      <p className="text-[11px] text-muted">No categories yet.</p>
                    ) : (
                      categoryOptions.map((option) => {
                        const picked = (sectionForm.categories ?? []).includes(option._id);
                        return (
                          <label
                            key={option._id}
                            className="flex cursor-pointer items-center gap-2 text-[12px]"
                          >
                            <input
                              type="checkbox"
                              className="accent-[#5b4030]"
                              checked={picked}
                              onChange={(event) =>
                                setSectionForm({
                                  ...sectionForm,
                                  categories: event.target.checked
                                    ? [...(sectionForm.categories ?? []), option._id]
                                    : (sectionForm.categories ?? []).filter((id) => id !== option._id),
                                })
                              }
                            />
                            {option.image ? (
                              <Image
                                src={option.image}
                                alt=""
                                width={22}
                                height={26}
                                className="h-[26px] w-[22px] object-cover"
                              />
                            ) : (
                              <span className="h-[26px] w-[22px] bg-beige" />
                            )}
                            <span className="flex-1">{option.name}</span>
                            <span className="text-[10.5px] text-muted">{option.productCount} {option.productCount === 1 ? "item" : "items"}</span>
                            {!option.isActive ? (
                              <span className="bg-beige px-1 text-[9px] uppercase tracking-[0.1em] text-ink-soft">hidden</span>
                            ) : null}
                          </label>
                        );
                      })
                    )}
                  </div>
                  <p className="mt-1 text-[10.5px] text-muted">
                    Left unticked = every active category appears automatically, so a new category shows up
                    on the homepage the moment you create it.
                  </p>
                </div>
              </>
            ) : null}
            {sectionForm.type === "featured_categories" ? null : (
              <AdminField label="Product limit">
                <input type="number" min={1} max={24} className={adminInput} value={sectionForm.limit ?? 8} onChange={(event) => setSectionForm({ ...sectionForm, limit: Number(event.target.value) })} />
              </AdminField>
            )}
            <AdminField label="Display order">
              <input type="number" min={0} className={adminInput} value={sectionForm.order ?? 0} onChange={(event) => setSectionForm({ ...sectionForm, order: Number(event.target.value) })} />
            </AdminField>
            <div className="border border-line bg-white px-2 py-1 sm:col-span-2">
              <AdminToggle checked={Boolean(sectionForm.isActive)} onChange={(value) => setSectionForm({ ...sectionForm, isActive: value })} label="Section visible" />
            </div>
            <div className="sm:col-span-2 flex justify-end gap-2">
              <button type="button" onClick={() => setSectionForm(null)} className="border border-line px-4 py-2 text-[11px] uppercase tracking-[0.1em] hover:border-ink">
                Cancel
              </button>
              <button
                type="button"
                onClick={saveSection}
                disabled={savingSection}
                className="flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[11px] uppercase tracking-[0.1em] text-ivory hover:bg-brown-dark disabled:opacity-60"
              >
                {savingSection ? <Loader2 size={12} className="animate-spin" /> : null}
                Save section
              </button>
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog open={Boolean(deleteSlide)} title="Delete slide?" message="This hero slide will be removed from the homepage." onConfirm={removeSlide} onCancel={() => setDeleteSlide(null)} />
      <ConfirmDialog open={Boolean(deleteSection)} title="Remove section?" message="This homepage section will no longer render." onConfirm={removeSection} onCancel={() => setDeleteSection(null)} />
    </div>
  );
}
