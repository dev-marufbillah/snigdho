"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { AdminField, adminInput, AdminToggle } from "@/components/admin/ui";
import { slugify } from "@/lib/utils";
import { SHOP_OPTIONS } from "@/lib/shops";

export interface ProductFormValues {
  _id?: string;
  name: string;
  slug: string;
  sku: string;
  section: "men" | "women" | "both";
  shortDescription: string;
  description: string;
  price: number;
  compareAtPrice: number | null;
  costPrice: number | null;
  images: string[];
  /** Primary category — the master with the top-level category. */
  category: string;
  /** Every category the piece belongs to (primary first). */
  categories: string[];
  subcategory: string;
  /** Subcategories, one per chosen category at most. */
  subcategories: string[];
  collections: string[];
  tags: string[];
  sizes: string[];
  colors: { name: string; hex: string }[];
  variants: { sku: string; size: string; color: string; colorHex?: string; stock: number; price?: number }[];
  lowStockThreshold: number;
  weight: number | null;
  status: "draft" | "published";
  isFeatured: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  returnPolicy: string;
  metaTitle: string;
  metaDescription: string;
}

export const EMPTY_PRODUCT: ProductFormValues = {
  name: "", slug: "", sku: "", section: "both", shortDescription: "", description: "",
  price: 0, compareAtPrice: null, costPrice: null, images: [],
  category: "", categories: [], subcategory: "", subcategories: [], collections: [], tags: [], sizes: [], colors: [], variants: [],
  lowStockThreshold: 5, weight: null, status: "draft",
  isFeatured: false, isNewArrival: false, isBestSeller: false,
  returnPolicy: "", metaTitle: "", metaDescription: "",
};

/** Presets are only a shortcut — any size the shop needs can be typed in. */
/**
 * Every size the shop sells, grouped by the kind of product. Nothing here is a hard
 * limit — the box underneath adds anything else (UK 6.5, 44, custom lengths…).
 */
const SIZE_GROUPS: { label: string; hint: string; sizes: string[] }[] = [
  { label: "Letter", hint: "tops, knitwear", sizes: ["XS", "S", "M", "L", "XL", "XXL", "XXXL"] },
  { label: "Waist", hint: "trousers, jeans", sizes: ["28", "30", "32", "34", "36", "38", "40", "42", "44", "46"] },
  { label: "Shoe — women", hint: "UK size", sizes: ["36", "37", "38", "39", "40", "41"] },
  { label: "Shoe — men", hint: "EU size", sizes: ["39", "40", "41", "42", "43", "44", "45", "46"] },
  { label: "Kids", hint: "age", sizes: ["0-6M", "6-12M", "1-2Y", "3-4Y", "5-6Y", "7-8Y", "9-10Y"] },
  { label: "Free", hint: "", sizes: ["Free Size", "One Size"] },
];
/** Flattened presets — used to decide whether a size is "custom". */
const SIZE_PRESETS = [...new Set(SIZE_GROUPS.flatMap((group) => group.sizes))];
/** Shortcuts that drop a whole set into the product in one tap. */
const SIZE_QUICK_SETS: { label: string; sizes: string[] }[] = [
  { label: "Garment XS–XL", sizes: ["XS", "S", "M", "L", "XL"] },
  { label: "Shoe UK 36–41", sizes: ["36", "37", "38", "39", "40", "41"] },
  { label: "Shoe EU 39–45", sizes: ["39", "40", "41", "42", "43", "44", "45"] },
  { label: "Free size", sizes: ["One Size"] },
];

export function ProductForm({
  initial,
  categories,
  collections,
}: {
  initial: ProductFormValues;
  categories: { _id: string; name: string; slug: string; parent?: string | null; section?: string }[];
  collections: { _id: string; name: string; slug: string }[];
}) {
  const router = useRouter();
  const [form, setForm] = useState<ProductFormValues>(initial);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [tab, setTab] = useState<"basics" | "variants" | "seo">("basics");
  const [newTag, setNewTag] = useState("");
  const [newSize, setNewSize] = useState("");
  const [newColor, setNewColor] = useState({ name: "", hex: "#b08b62" });

  const isEdit = Boolean(initial._id);

  /** Top-level categories that belong to the chosen shop (plus shared ones). */
  const sectionCategories = useMemo(
    () =>
      categories.filter(
        (category) =>
          !category.parent &&
          (form.section === "both" || !category.section || category.section === "both" || category.section === form.section),
      ),
    [categories, form.section],
  );
  function set<K extends keyof ProductFormValues>(key: K, value: ProductFormValues[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  /** Add or remove a category; the first one in the list is the primary. */
  function toggleCategory(id: string) {
    setForm((previous) => {
      const has = previous.categories.includes(id);
      const categoriesNext = has
        ? previous.categories.filter((value) => value !== id)
        : [...previous.categories, id];
      // Drop any chosen subcategory (at any depth) that belonged to a removed category.
      const rootOf = (id: string): string => {
        let node = categories.find((c) => c._id === id);
        while (node?.parent) node = categories.find((c) => c._id === node!.parent);
        return node?._id ?? id;
      };
      const subsNext = previous.subcategories.filter((sub) => categoriesNext.includes(rootOf(sub)));
      return {
        ...previous,
        categories: categoriesNext,
        category: categoriesNext[0] ?? "",
        subcategories: subsNext,
        subcategory: subsNext[0] ?? "",
      };
    });
  }

  /** The chain of chosen subcategories below a top category, deepest last. */
  function pathFor(rootId: string): string[] {
    const path: string[] = [];
    let level = categories.filter((c) => c.parent === rootId);
    for (;;) {
      const chosen = level.find((child) => form.subcategories.includes(child._id));
      if (!chosen) break;
      path.push(chosen._id);
      level = categories.filter((c) => c.parent === chosen._id);
    }
    return path;
  }

  /** Replace the whole chain under one top category (levels can be any depth). */
  function setPath(rootId: string, path: string[]) {
    setForm((previous) => {
      const descendants = (id: string): string[] =>
        categories.filter((c) => c.parent === id).flatMap((child) => [child._id, ...descendants(child._id)]);
      const subtree = new Set(descendants(rootId));
      const others = previous.subcategories.filter((sub) => !subtree.has(sub));
      const next = [...others, ...path];
      return { ...previous, subcategories: next, subcategory: next[0] ?? "" };
    });
  }

  function toggleSize(size: string) {
    const active = form.sizes.includes(size);
    const next = active ? form.sizes.filter((item) => item !== size) : [...form.sizes, size];
    set("sizes", next);
    // Keep the variant grid in step so stock is never lost for a removed size.
    if (active) set("variants", form.variants.filter((variant) => variant.size !== size));
  }

  function applyQuickSet(sizes: string[]) {
    set("sizes", sizes);
    // Variant rows are regenerated from the new size list, stock reset to 0.
    set(
      "variants",
      sizes.flatMap((size) =>
        form.colors.map((color) => ({
          sku: `${form.sku || "SKU"}-${size}-${color.name.slice(0, 3).toUpperCase()}`.replace(/\s+/g, ""),
          size,
          color: color.name,
          colorHex: color.hex,
          stock: 0,
        })),
      ),
    );
    toast.success(`${sizes.length} sizes applied.`);
  }

  function addCustomSize() {
    // Accept "S, M, 40" — splitting on commas saves a shop owner a lot of clicks.
    const parts = newSize
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    if (!parts.length) return;
    const merged = [...form.sizes];
    for (const part of parts) {
      if (!merged.some((size) => size.toLowerCase() === part.toLowerCase())) merged.push(part);
    }
    set("sizes", merged);
    setNewSize("");
  }

  /** Generate one variant row per size × colour combination. */
  function generateVariants() {
    if (!form.sizes.length || !form.colors.length) {
      toast.error("Add at least one size and one colour first.");
      return;
    }
    const existing = new Map(form.variants.map((variant) => [`${variant.size}|${variant.color}`, variant]));
    const variants = form.sizes.flatMap((size) =>
      form.colors.map((color) => {
        const key = `${size}|${color.name}`;
        const found = existing.get(key);
        return (
          found ?? {
            sku: `${form.sku || "SKU"}-${size}-${color.name.slice(0, 3).toUpperCase()}`,
            size,
            color: color.name,
            colorHex: color.hex,
            stock: 0,
          }
        );
      }),
    );
    set("variants", variants);
    toast.success(`${variants.length} variants generated.`);
  }

  async function save(publish?: boolean) {
    setSaving(true);
    setErrors({});
    try {
      const payload = {
        ...form,
        status: publish === undefined ? form.status : publish ? "published" : "draft",
        compareAtPrice: form.compareAtPrice || null,
        costPrice: form.costPrice || null,
        weight: form.weight || null,
        // Primary category stays authoritative for the storefront URL & breadcrumb.
        category: form.categories[0] ?? form.category,
        categories: form.categories.length ? form.categories : form.category ? [form.category] : [],
        subcategory: (form.subcategories.find((sub) => sub) ?? form.subcategory) || "",
        subcategories: form.subcategories.filter(Boolean),
      };
      const res = await fetch(
        isEdit ? `/api/admin/products/${initial._id}` : "/api/admin/products",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const json = (await res.json()) as {
        ok: boolean;
        error?: string;
        fieldErrors?: Record<string, string>;
        data?: { id: string };
      };
      if (!json.ok) {
        if (json.fieldErrors) setErrors(json.fieldErrors);
        throw new Error(json.error ?? "Could not save the product.");
      }
      toast.success(isEdit ? "Product updated." : "Product created.");
      router.push("/admin/products");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the product.");
    } finally {
      setSaving(false);
    }
  }

  const totalStock = form.variants.reduce((sum, variant) => sum + (Number(variant.stock) || 0), 0);

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
      <div className="order-2 space-y-4 xl:order-none">
        {/* Tabs */}
        <div className="flex gap-1 border-b border-line">
          {([
            ["basics", "Basics"],
            ["variants", `Variants (${form.variants.length})`],
            ["seo", "SEO"],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`-mb-px border-b-2 px-3.5 py-2 text-[11.5px] uppercase tracking-[0.1em] transition-colors ${
                tab === key ? "border-brown text-ink" : "border-transparent text-muted hover:text-ink"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "basics" ? (
          <div className="space-y-4 border border-line bg-white/70 p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <AdminField label="Product name *" error={errors.name} className="sm:col-span-2">
                <input
                  className={adminInput}
                  value={form.name}
                  onChange={(event) => {
                    const name = event.target.value;
                    setForm((previous) => ({
                      ...previous,
                      name,
                      slug: previous.slug && initial.slug ? previous.slug : slugify(name),
                    }));
                  }}
                />
              </AdminField>
              <AdminField label="Slug *" error={errors.slug} hint="Used in the product URL">
                <input className={adminInput} value={form.slug} onChange={(event) => set("slug", slugify(event.target.value))} />
              </AdminField>
              <AdminField label="SKU *" error={errors.sku} hint="Unique stock keeping unit">
                <input
                  className={adminInput}
                  value={form.sku}
                  onChange={(event) => set("sku", event.target.value.toUpperCase())}
                />
              </AdminField>
              <AdminField label="Price (৳) *" error={errors.price}>
                <input
                  type="number"
                  min={0}
                  className={adminInput}
                  value={form.price || ""}
                  onChange={(event) => set("price", Number(event.target.value))}
                />
              </AdminField>
              <AdminField label="Compare-at price (৳)" hint="Shows as a crossed-out original price">
                <input
                  type="number"
                  min={0}
                  className={adminInput}
                  value={form.compareAtPrice ?? ""}
                  onChange={(event) => set("compareAtPrice", event.target.value ? Number(event.target.value) : null)}
                />
              </AdminField>
              <AdminField
                label="Shop *"
                hint="Pick the shop first, then tick its categories below. “Both shops” is for shared pieces like accessories."
              >
                <select
                  className={adminInput}
                  value={form.section}
                  onChange={(event) => {
                    const section = event.target.value as "men" | "women" | "both";
                    setForm((previous) => {
                      // Categories that no longer belong to this shop are dropped.
                      const kept = previous.categories.filter((id) => {
                        const category = categories.find((c) => c._id === id);
                        if (!category) return false;
                        if (section === "both") return true;
                        return !category.section || category.section === "both" || category.section === section;
                      });
                      const subsKept = previous.subcategories.filter((sub) =>
                        kept.some((cat) => categories.some((c) => c._id === sub && c.parent === cat)),
                      );
                      return {
                        ...previous,
                        section,
                        categories: kept,
                        category: kept[0] ?? "",
                        subcategories: subsKept,
                        subcategory: subsKept[0] ?? "",
                      };
                    });
                  }}
                >
                  {SHOP_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </AdminField>
              <AdminField
                label="Categories *"
                className="sm:col-span-2"
                error={errors.category}
                hint="Tick every category this piece belongs to — the first one is the primary (used in its URL). You can pick more than one."
              >
                <div className="max-h-52 space-y-1 overflow-y-auto border border-line bg-white p-2">
                  {sectionCategories.length === 0 ? (
                    <p className="p-2 text-[11.5px] text-muted">
                      No categories in this shop yet.{" "}
                      <a href="/admin/categories" target="_blank" rel="noreferrer" className="text-brown hover:underline">
                        Create one →
                      </a>
                    </p>
                  ) : null}
                  {sectionCategories.map((category) => {
                    const checked = form.categories.includes(category._id);
                    const primary = form.categories[0] === category._id;
                    const subs = categories.filter((child) => child.parent === category._id);
                    return (
                      <div key={category._id} className={checked ? "border border-line bg-[#faf8f4]" : "border border-transparent"}>
                        <label className="flex cursor-pointer items-center gap-2 p-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleCategory(category._id)}
                            className="h-4 w-4 shrink-0 accent-[#3a2f28]"
                          />
                          <span className="min-w-0 flex-1 truncate text-[12.5px]">{category.name}</span>
                          {category.section === "both" || !category.section ? (
                            <span className="shrink-0 bg-beige px-1.5 py-0.5 text-[8.5px] uppercase tracking-[0.1em] text-ink-soft">
                              Both shops
                            </span>
                          ) : null}
                          {primary ? (
                            <span className="shrink-0 bg-brown px-1.5 py-0.5 text-[8.5px] uppercase tracking-[0.1em] text-ivory">
                              Primary
                            </span>
                          ) : null}
                        </label>
                        {checked && subs.length ? (
                          <div className="space-y-1 px-2 pb-2 pl-8">
                            {/*
                              One select per level, so a piece can be filed at any depth:
                              Shoes → Boots → Chelsea Boots. Each level appears once the
                              level above it has a choice with children of its own.
                            */}
                            {(() => {
                              const path = pathFor(category._id);
                              const levels: { parent: { _id: string; name: string }; options: typeof subs }[] = [];
                              let parent = { _id: category._id, name: category.name };
                              let options = subs;
                              for (let index = 0; options.length > 0; index += 1) {
                                levels.push({ parent, options });
                                const picked = options.find((child) => child._id === path[index]);
                                if (!picked) break;
                                parent = { _id: picked._id, name: picked.name };
                                options = categories.filter((child) => child.parent === picked._id);
                              }
                              return levels.map((level, index) => (
                                <select
                                  key={level.parent._id}
                                  aria-label={`${level.parent.name} subcategory`}
                                  className="w-full border border-line bg-white px-2 py-1.5 text-[11.5px] focus:border-brown focus:outline-none"
                                  value={path[index] ?? ""}
                                  onChange={(event) =>
                                    setPath(category._id, [...path.slice(0, index), event.target.value].filter(Boolean))
                                  }
                                >
                                  <option value="">{level.parent.name} — any {index === 0 ? "subcategory" : "level below"}</option>
                                  {level.options.map((child) => (
                                    <option key={child._id} value={child._id}>{child.name}</option>
                                  ))}
                                </select>
                              ));
                            })()}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-1">
                  <span className="text-[10.5px] text-muted">
                    {form.categories.length} selected
                    {form.categories.length > 1 ? ` · primary: ${categories.find((c) => c._id === form.categories[0])?.name ?? ""}` : ""}
                  </span>
                  <a href="/admin/categories" target="_blank" rel="noreferrer" className="text-[10.5px] text-brown hover:underline">
                    + Add a new category or subcategory (new tab)
                  </a>
                </div>
              </AdminField>

              <AdminField label="Collections" className="sm:col-span-2" hint="Optional — edit like “The Winter Edit”">
                <div className="flex flex-wrap gap-1.5">
                  {collections.length === 0 ? <span className="text-[11.5px] text-muted">No collections yet.</span> : null}
                  {collections.map((collection) => {
                    const checked = form.collections.includes(collection._id);
                    return (
                      <button
                        key={collection._id}
                        type="button"
                        onClick={() =>
                          set("collections", checked
                            ? form.collections.filter((id) => id !== collection._id)
                            : [...form.collections, collection._id])
                        }
                        className={`border px-2.5 py-1.5 text-[11px] transition-colors ${
                          checked ? "border-ink bg-ink text-ivory" : "border-line bg-white text-ink-soft hover:border-ink"
                        }`}
                      >
                        {collection.name}
                      </button>
                    );
                  })}
                </div>
              </AdminField>

              <AdminField label="Short description" className="sm:col-span-2" error={errors.shortDescription}>
                <input
                  className={adminInput}
                  maxLength={400}
                  value={form.shortDescription}
                  onChange={(event) => set("shortDescription", event.target.value)}
                  placeholder="One line that sells the piece"
                />
              </AdminField>
              <AdminField label="Full description *" className="sm:col-span-2" error={errors.description}>
                <textarea
                  rows={7}
                  className={adminInput}
                  value={form.description}
                  onChange={(event) => set("description", event.target.value)}
                  placeholder="Fabric, fit, care and styling notes…"
                />
              </AdminField>
            </div>

            <AdminField label="Images *" error={errors.images}>
              <ImageUploader images={form.images} onChange={(images) => set("images", images)} folder="products" max={8} />
            </AdminField>

            <div className="grid gap-3 sm:grid-cols-1">
              <AdminField label="Tags">
                <div className="flex gap-1.5">
                  <input
                    className={adminInput}
                    value={newTag}
                    onChange={(event) => setNewTag(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        const tag = newTag.trim();
                        if (tag && !form.tags.includes(tag)) set("tags", [...form.tags, tag]);
                        setNewTag("");
                      }
                    }}
                    placeholder="wool, winter…"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const tag = newTag.trim();
                      if (tag && !form.tags.includes(tag)) set("tags", [...form.tags, tag]);
                      setNewTag("");
                    }}
                    className="shrink-0 border border-line px-2.5 text-[11px] hover:border-ink"
                  >
                    Add
                  </button>
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {form.tags.map((tag) => (
                    <span key={tag} className="flex items-center gap-1 bg-beige px-1.5 py-0.5 text-[10px]">
                      {tag}
                      <button
                        type="button"
                        onClick={() => set("tags", form.tags.filter((item) => item !== tag))}
                        aria-label={`Remove ${tag}`}
                        className="text-muted hover:text-red-700"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </AdminField>
            </div>
          </div>
        ) : null}

        {tab === "variants" ? (
          <div className="space-y-4 border border-line bg-white/70 p-4">
            <div>
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-[10.5px] font-medium uppercase tracking-[0.14em] text-muted">
                  Sizes <span className="normal-case tracking-normal text-ink-soft">({form.sizes.length} selected)</span>
                </p>
                {form.sizes.length ? (
                  <button
                    type="button"
                    onClick={() => {
                      set("sizes", []);
                      set("variants", []);
                    }}
                    className="text-[10.5px] text-muted underline hover:text-ink"
                  >
                    Clear all
                  </button>
                ) : null}
              </div>

              <div className="space-y-2">
                {SIZE_GROUPS.map((group) => (
                  <div key={group.label} className="flex flex-wrap items-center gap-1.5">
                    <span className="w-24 shrink-0 text-[9.5px] uppercase leading-tight tracking-[0.12em] text-muted/80">
                      {group.label}
                      {group.hint ? <em className="block not-italic text-[8.5px] text-muted/60">{group.hint}</em> : null}
                    </span>
                    {[...new Set([...group.sizes, ...form.sizes.filter((size) => group.sizes.includes(size))])].map(
                      (size) => {
                        const active = form.sizes.includes(size);
                        return (
                          <button
                            key={size}
                            type="button"
                            onClick={() => toggleSize(size)}
                            className={`border px-2.5 py-1 text-[11.5px] transition-colors ${
                              active ? "border-ink bg-ink text-ivory" : "border-line hover:border-ink"
                            }`}
                          >
                            {size}
                          </button>
                        );
                      },
                    )}
                  </div>
                ))}
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="w-24 shrink-0 text-[9.5px] uppercase tracking-[0.12em] text-muted/80">Quick set</span>
                {SIZE_QUICK_SETS.map((set) => (
                  <button
                    key={set.label}
                    type="button"
                    onClick={() => applyQuickSet(set.sizes)}
                    className="border border-dashed border-line px-2.5 py-1 text-[11px] text-ink-soft transition-colors hover:border-ink hover:text-ink"
                  >
                    {set.label}
                  </button>
                ))}
              </div>

              {/* Anything not in the presets lives here — 40, 42, 3XL, 5-6Y… */}
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-line pt-2.5">
                <input
                  value={newSize}
                  onChange={(event) => setNewSize(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      addCustomSize();
                    }
                  }}
                  placeholder="Add your own size — e.g. 40 or 3XL (comma = several)"
                  className="min-w-[180px] flex-1 border border-line bg-white px-2 py-1 text-[11.5px] focus:border-brown focus:outline-none"
                />
                <button
                  type="button"
                  onClick={addCustomSize}
                  className="flex items-center gap-1 border border-line px-2.5 py-1 text-[11px] hover:border-ink"
                >
                  <Plus size={11} /> Add size
                </button>
              </div>

              {form.sizes.filter((size) => !SIZE_PRESETS.includes(size)).length ? (
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="text-[9.5px] uppercase tracking-[0.12em] text-muted/80">Custom</span>
                  {form.sizes
                    .filter((size) => !SIZE_PRESETS.includes(size))
                    .map((size) => (
                      <span key={size} className="flex items-center gap-1 bg-ink px-2 py-1 text-[11.5px] text-ivory">
                        {size}
                        <button
                          type="button"
                          onClick={() => toggleSize(size)}
                          aria-label={`Remove ${size}`}
                          className="text-ivory/70 hover:text-ivory"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                </div>
              ) : null}
            </div>

            <div>
              <p className="mb-2 text-[10.5px] font-medium uppercase tracking-[0.14em] text-muted">Colours</p>
              <div className="flex flex-wrap items-center gap-2">
                {form.colors.map((color) => (
                  <span key={color.name} className="flex items-center gap-1.5 border border-line px-2 py-1 text-[11px]">
                    <span className="h-3 w-3 rounded-full border border-line" style={{ background: color.hex }} />
                    {color.name}
                    <button
                      type="button"
                      onClick={() => set("colors", form.colors.filter((item) => item.name !== color.name))}
                      aria-label={`Remove ${color.name}`}
                      className="text-muted hover:text-red-700"
                    >
                      ×
                    </button>
                  </span>
                ))}
                <div className="flex items-center gap-1.5">
                  <input
                    value={newColor.name}
                    onChange={(event) => setNewColor({ ...newColor, name: event.target.value })}
                    placeholder="Colour name"
                    className="w-full min-w-0 border border-line bg-white px-2 py-1 text-[11.5px] focus:border-brown focus:outline-none sm:w-28"
                  />
                  <input
                    type="color"
                    value={newColor.hex}
                    onChange={(event) => setNewColor({ ...newColor, hex: event.target.value })}
                    aria-label="Colour value"
                    className="h-8 w-9 shrink-0 border border-line bg-white sm:h-7 sm:w-8"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const name = newColor.name.trim();
                      if (!name) return;
                      if (form.colors.some((item) => item.name.toLowerCase() === name.toLowerCase())) {
                        toast.error("That colour is already added.");
                        return;
                      }
                      set("colors", [...form.colors, { name, hex: newColor.hex }]);
                      setNewColor({ name: "", hex: "#b08b62" });
                    }}
                    className="border border-line px-2 py-1 text-[11px] hover:border-ink"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
              <button
                type="button"
                onClick={generateVariants}
                className="flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-1.5 text-[11px] uppercase tracking-[0.1em] text-ivory hover:bg-brown-dark"
              >
                <Plus size={12} /> Generate variants
              </button>
              <span className="text-[11px] text-muted">Total stock: <strong>{totalStock}</strong></span>
            </div>

            {form.variants.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-left">
                  <thead>
                    <tr className="border-b border-line">
                      {["Size", "Colour", "SKU", "Stock", "Price override", ""].map((header) => (
                        <th key={header} className="px-2 py-2 text-[9.5px] uppercase tracking-[0.14em] text-muted">
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {form.variants.map((variant, index) => (
                      <tr key={`${variant.size}-${variant.color}-${index}`} className="border-b border-line/60">
                        <td className="px-2 py-1.5 text-[12px]">{variant.size}</td>
                        <td className="px-2 py-1.5 text-[12px]">
                          <span className="flex items-center gap-1.5">
                            <span
                              className="h-3 w-3 rounded-full border border-line"
                              style={{ background: variant.colorHex ?? "#ddd" }}
                            />
                            {variant.color}
                          </span>
                        </td>
                        <td className="px-2 py-1.5">
                          <input
                            value={variant.sku}
                            onChange={(event) => {
                              const variants = [...form.variants];
                              variants[index] = { ...variant, sku: event.target.value.toUpperCase() };
                              set("variants", variants);
                            }}
                            className="w-36 border border-line bg-white px-1.5 py-1 text-[11px] focus:border-brown focus:outline-none"
                          />
                        </td>
                        <td className="px-2 py-1.5">
                          <input
                            type="number"
                            min={0}
                            value={variant.stock}
                            onChange={(event) => {
                              const variants = [...form.variants];
                              variants[index] = { ...variant, stock: Number(event.target.value) };
                              set("variants", variants);
                            }}
                            className="w-16 border border-line bg-white px-1.5 py-1 text-[11px] focus:border-brown focus:outline-none"
                          />
                        </td>
                        <td className="px-2 py-1.5">
                          <input
                            type="number"
                            min={0}
                            value={variant.price ?? ""}
                            placeholder="—"
                            onChange={(event) => {
                              const variants = [...form.variants];
                              variants[index] = {
                                ...variant,
                                price: event.target.value ? Number(event.target.value) : undefined,
                              };
                              set("variants", variants);
                            }}
                            className="w-20 border border-line bg-white px-1.5 py-1 text-[11px] focus:border-brown focus:outline-none"
                          />
                        </td>
                        <td className="px-2 py-1.5 text-right">
                          <button
                            type="button"
                            onClick={() => set("variants", form.variants.filter((_, i) => i !== index))}
                            aria-label="Remove variant"
                            className="text-muted hover:text-red-700"
                          >
                            <Trash2 size={12} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="py-6 text-center text-[12px] text-muted">
                No variants yet. Add sizes and colours, then generate.
              </p>
            )}
          </div>
        ) : null}

        {tab === "seo" ? (
          <div className="space-y-3 border border-line bg-white/70 p-4">
            <AdminField label="Meta title" hint={`${form.metaTitle.length}/200 characters`}>
              <input className={adminInput} maxLength={200} value={form.metaTitle} onChange={(event) => set("metaTitle", event.target.value)} />
            </AdminField>
            <AdminField label="Meta description" hint={`${form.metaDescription.length}/320 characters`}>
              <textarea
                rows={3}
                className={adminInput}
                maxLength={320}
                value={form.metaDescription}
                onChange={(event) => set("metaDescription", event.target.value)}
              />
            </AdminField>
            <AdminField label="Return policy note" hint="Shown on the product page">
              <input className={adminInput} value={form.returnPolicy} onChange={(event) => set("returnPolicy", event.target.value)} />
            </AdminField>
            <div className="border border-line bg-[#faf8f4] p-3">
              <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Search preview</p>
              <p className="mt-1.5 truncate text-[13px] text-blue-800">{form.metaTitle || form.name || "Product title"}</p>
              <p className="text-[10.5px] text-emerald-800">snigdho.com/product/{form.slug || "slug"}</p>
              <p className="mt-0.5 line-clamp-2 text-[11px] text-muted">
                {form.metaDescription || form.shortDescription || "Meta description preview…"}
              </p>
            </div>
          </div>
        ) : null}
      </div>

      {/* Sidebar */}
      {/* On phones the aside dissolves (display: contents) so the Publish card can
          sit directly under the title and the form itself comes next; desktop
          keeps it as the right-hand rail. */}
      <aside className="contents xl:block xl:space-y-4">
        <div className="order-1 border border-line bg-white/70 p-4 xl:order-none">
          <p className="mb-2 text-[10.5px] font-medium uppercase tracking-[0.14em] text-muted">Publish</p>
          <div className="flex items-center justify-between border-b border-line pb-2">
            <span className="text-[12px] text-ink-soft">Status</span>
            <span
              className={`px-2 py-0.5 text-[9.5px] uppercase tracking-[0.1em] ${
                form.status === "published" ? "bg-emerald-50 text-emerald-800" : "bg-beige text-ink-soft"
              }`}
            >
              {form.status}
            </span>
          </div>
          <div className="mt-3 hidden gap-2 xl:grid">
            <button
              type="button"
              onClick={() => save(true)}
              disabled={saving}
              className="flex h-10 items-center justify-center gap-1.5 rounded-full bg-ink text-[11.5px] uppercase tracking-[0.12em] text-ivory hover:bg-brown-dark disabled:opacity-60"
            >
              {saving ? <Loader2 size={13} className="animate-spin" /> : null}
              {isEdit ? "Save & publish" : "Publish product"}
            </button>
            <button
              type="button"
              onClick={() => save(false)}
              disabled={saving}
              className="flex h-10 items-center justify-center gap-1.5 border border-line text-[11.5px] uppercase tracking-[0.12em] text-ink-soft hover:border-ink disabled:opacity-60"
            >
              Save as draft
            </button>
            <button
              type="button"
              onClick={() => router.push("/admin/products")}
              className="text-[10.5px] uppercase tracking-[0.12em] text-muted hover:text-ink"
            >
              Cancel
            </button>
          </div>
        </div>

        <div className="order-3 border border-line bg-white/70 p-4 xl:order-none">
          <p className="mb-1 text-[10.5px] font-medium uppercase tracking-[0.14em] text-muted">Merchandising</p>
          <AdminToggle checked={form.isFeatured} onChange={(value) => set("isFeatured", value)} label="Featured" />
          <AdminToggle checked={form.isNewArrival} onChange={(value) => set("isNewArrival", value)} label="New arrival" />
          <AdminToggle checked={form.isBestSeller} onChange={(value) => set("isBestSeller", value)} label="Best seller" />
        </div>

        <div className="order-4 border border-line bg-white/70 p-4 xl:order-none">
          <p className="mb-2 text-[10.5px] font-medium uppercase tracking-[0.14em] text-muted">Inventory</p>
          <AdminField label="Low stock threshold">
            <input
              type="number"
              min={0}
              className={adminInput}
              value={form.lowStockThreshold}
              onChange={(event) => set("lowStockThreshold", Number(event.target.value))}
            />
          </AdminField>
          <div className="mt-2">
            <AdminField label="Weight (kg)">
              <input
                type="number"
                min={0}
                step="0.1"
                className={adminInput}
                value={form.weight ?? ""}
                onChange={(event) => set("weight", event.target.value ? Number(event.target.value) : null)}
              />
            </AdminField>
          </div>
          <p className="mt-2 text-[10.5px] text-muted">
            Stock is calculated from variants: <strong>{totalStock}</strong> units.
          </p>
        </div>
      </aside>

      {/* Phone action bar — the form is ~4700px tall, so keep save reachable */}
      <div className="sticky bottom-0 z-30 order-last -mx-4 mt-1 border-t border-line bg-ivory/95 px-4 py-2.5 backdrop-blur sm:-mx-6 sm:px-6 xl:hidden">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => save(true)}
            disabled={saving}
            className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-ink text-[11.5px] uppercase tracking-[0.12em] text-ivory hover:bg-brown-dark disabled:opacity-60"
          >
            {saving ? <Loader2 size={13} className="animate-spin" /> : null}
            {isEdit ? "Save & publish" : "Publish"}
          </button>
          <button
            type="button"
            onClick={() => save(false)}
            disabled={saving}
            className="flex h-10 items-center justify-center border border-line px-3.5 text-[11px] uppercase tracking-[0.12em] text-ink-soft hover:border-ink disabled:opacity-60"
          >
            Draft
          </button>
        </div>
      </div>
    </div>
  );
}
