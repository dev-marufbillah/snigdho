"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { AdminField, adminInput, AdminToggle, MobileList } from "@/components/admin/ui";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { cn } from "@/lib/utils";
import { SHOP_LABEL, SHOP_OPTIONS } from "@/lib/shops";

export interface AdminCategoryNode {
  _id: string;
  name: string;
  slug: string;
  section: "men" | "women" | "both";
  description: string;
  image: string;
  order: number;
  isActive: boolean;
  showInNav: boolean;
  productCount: number;
  children: { _id: string; name: string; slug: string; image: string; isActive: boolean }[];
}

export interface AdminCollectionNode {
  _id: string;
  name: string;
  slug: string;
  section: "men" | "women" | "both";
  description: string;
  image: string;
  order: number;
  isActive: boolean;
  featured: boolean;
}

type Tab = "categories" | "collections" | "subcategories";

export function CategoryBrowserManager({
  categories,
  collections,
}: {
  categories: AdminCategoryNode[];
  collections: AdminCollectionNode[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("categories");
  const [rows, setRows] = useState(categories);
  const [featured, setFeatured] = useState(collections);
  const [savingId, setSavingId] = useState<string | null>(null);

  function patchRow(id: string, patch: Partial<AdminCategoryNode>) {
    setRows((current) => current.map((row) => (row._id === id ? { ...row, ...patch } : row)));
  }

  function patchCollection(id: string, patch: Partial<AdminCollectionNode>) {
    setFeatured((current) => current.map((row) => (row._id === id ? { ...row, ...patch } : row)));
  }

  async function saveCategory(row: AdminCategoryNode) {
    setSavingId(row._id);
    try {
      const res = await fetch(`/api/admin/categories/${row._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: row.name,
          description: row.description,
          image: row.image,
          order: row.order,
          isActive: row.isActive,
          showInNav: row.showInNav,
        }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!json.ok) throw new Error(json.error ?? "Could not save.");
      toast.success(`${row.name} updated.`);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save.");
    } finally {
      setSavingId(null);
    }
  }

  async function saveCollection(row: AdminCollectionNode) {
    setSavingId(row._id);
    try {
      const res = await fetch(`/api/admin/collections/${row._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: row.name,
          description: row.description,
          banner: row.image,
          section: row.section ?? "both",
          order: row.order,
          isActive: row.isActive,
          featured: row.featured,
        }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!json.ok) throw new Error(json.error ?? "Could not save.");
      toast.success(`${row.name} updated.`);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save.");
    } finally {
      setSavingId(null);
    }
  }

  /** Reorder locally, then persist the whole order in one sweep. */
  async function move(index: number, direction: -1 | 1) {
    const next = [...rows];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target]!, next[index]!];
    const renumbered = next.map((row, i) => ({ ...row, order: i + 1 }));
    setRows(renumbered);
    try {
      await Promise.all(
        renumbered.map((row) =>
          fetch(`/api/admin/categories/${row._id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ order: row.order }),
          }),
        ),
      );
      toast.success("Order updated.");
      router.refresh();
    } catch {
      toast.error("Could not save the new order.");
    }
  }

  type SubcategoryRow = (typeof rows)[number]["children"][number] & { parentName: string };

  /** Shop switcher: see and edit one shop's tree at a time. */
  const [shopTab, setShopTab] = useState<"all" | "men" | "women" | "both">("all");
  const visibleRows = shopTab === "all" ? rows : rows.filter((row) => (row.section ?? "both") === shopTab);
  const visibleCollections = shopTab === "all" ? collections : collections.filter((row) => (row.section ?? "both") === shopTab);

  const subcategories = rows.flatMap((row) =>
    row.children.map((child) => ({ ...child, parentName: row.name })),
  );

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-1 border-b border-line">
        {(
          [
            ["categories", `Categories (${rows.length})`],
            ["subcategories", `Subcategories (${subcategories.length})`],
            ["collections", `Collections (${featured.length})`],
          ] as const
        ).map(([key, label]) => (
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
        ))}
      </div>

      {/* Which shop's tree am I editing? */}
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {([
          ["all", "All shops"],
          ["men", "Men's Fashion"],
          ["women", "Women's Fashion"],
          ["both", "Both shops"],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setShopTab(key)}
            className={cn(
              "border px-3 py-1.5 text-[11px] uppercase tracking-[0.1em] transition-colors",
              shopTab === key ? "border-ink bg-ink text-ivory" : "border-line bg-white text-ink-soft hover:border-ink",
            )}
          >
            {label}
          </button>
        ))}
        <span className="ml-auto text-[10.5px] text-muted">
          {tab === "collections" ? `${visibleCollections.length} edits` : `${visibleRows.length} categories`}
        </span>
      </div>

      {tab === "categories" ? (
        <div className="space-y-3">
          {visibleRows.map((row, index) => (
            <div key={row._id} className="border border-line bg-white/70">
              <div className="flex flex-col gap-4 p-3 sm:flex-row sm:flex-wrap sm:items-start sm:p-4">
                {/* Thumbnail */}
                <div className="relative h-24 w-20 shrink-0 self-start overflow-hidden bg-beige">
                  {row.image ? (
                    <Image src={row.image} alt="" fill sizes="80px" className="object-cover" />
                  ) : (
                    <span className="flex h-full items-center justify-center text-[10px] text-muted">No image</span>
                  )}
                </div>

                <div className="min-w-0 flex-1 basis-full sm:basis-64">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <AdminField label="Name">
                      <input
                        className={adminInput}
                        value={row.name}
                        onChange={(event) => patchRow(row._id, { name: event.target.value })}
                      />
                    </AdminField>
                    <AdminField label="Slug" hint="Drives the page URL">
                      <input className={`${adminInput} bg-beige/40`} value={row.slug} readOnly />
                    </AdminField>
                    <AdminField label="Short description" className="sm:col-span-2">
                      <input
                        className={adminInput}
                        value={row.description}
                        maxLength={160}
                        placeholder="Shown under the category name on the browser page"
                        onChange={(event) => patchRow(row._id, { description: event.target.value })}
                      />
                    </AdminField>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-4">
                    <div className="border border-line bg-white px-2 py-1">
                      <AdminToggle
                        checked={row.isActive}
                        onChange={(value) => patchRow(row._id, { isActive: value })}
                        label="Visible"
                      />
                    </div>
                    <div className="border border-line bg-white px-2 py-1">
                      <AdminToggle
                        checked={row.showInNav}
                        onChange={(value) => patchRow(row._id, { showInNav: value })}
                        label="In navigation"
                      />
                    </div>
                    <span className="bg-beige px-2 py-0.5 text-[9.5px] uppercase tracking-[0.1em] text-ink-soft">
                      {SHOP_LABEL[row.section ?? "both"]}
                    </span>
                    <span className="text-[11px] text-muted">
                      {row.productCount} {row.productCount === 1 ? "product" : "products"}
                      {row.children.length ? ` · ${row.children.length} subcategories` : ""}
                    </span>
                  </div>
                </div>

                {/* Order + save — sits inline on phones, to the right on desktop */}
                <div className="flex shrink-0 flex-row items-center justify-between gap-2 sm:flex-col sm:items-end">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => move(index, -1)}
                      disabled={index === 0}
                      aria-label={`Move ${row.name} up`}
                      className="border border-line p-1.5 hover:border-ink disabled:opacity-40"
                    >
                      <ArrowUp size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => move(index, 1)}
                      disabled={index === rows.length - 1}
                      aria-label={`Move ${row.name} down`}
                      className="border border-line p-1.5 hover:border-ink disabled:opacity-40"
                    >
                      <ArrowDown size={12} />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => saveCategory(row)}
                    disabled={savingId === row._id}
                    className="flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-1.5 text-[10.5px] uppercase tracking-[0.1em] text-ivory hover:bg-brown-dark disabled:opacity-60"
                  >
                    {savingId === row._id ? <Loader2 size={11} className="animate-spin" /> : <Save size={11} />}
                    Save
                  </button>
                </div>
              </div>

              {/* Image uploader */}
              <div className="border-t border-line bg-[#faf8f4] p-3 sm:p-4">
                <p className="mb-2 text-[10px] uppercase tracking-[0.14em] text-muted">Category image</p>
                <ImageUploader
                  images={row.image ? [row.image] : []}
                  single
                  folder="categories"
                  onChange={(images) => patchRow(row._id, { image: images[0] ?? "" })}
                />
                <p className="mt-1.5 text-[10.5px] text-muted">
                  Portrait crops work best (4:5). The first category in this list becomes the large feature card.
                </p>
              </div>
            </div>
          ))}

          {rows.length === 0 ? (
            <p className="border border-dashed border-line py-16 text-center text-[12.5px] text-muted">
              No categories yet — create one first.
            </p>
          ) : null}
        </div>
      ) : null}

      {tab === "subcategories" ? (
        <div className="border border-line bg-white/70">
          <MobileList
            items={subcategories}
            primary={(child: SubcategoryRow) => <p className="truncate text-[12.5px]">{child.name}</p>}
            fields={(child: SubcategoryRow) => [
              { label: "Parent", value: <span className="text-[11.5px] text-muted">{child.parentName}</span> },
              { label: "Slug", value: <span className="text-[11px] text-muted">{child.slug}</span> },
              {
                label: "Status",
                value: (
                  <span
                    className={cn(
                      "px-2 py-0.5 text-[9.5px] uppercase tracking-[0.1em]",
                      child.isActive ? "bg-emerald-50 text-emerald-800" : "bg-beige text-ink-soft",
                    )}
                  >
                    {child.isActive ? "Visible" : "Hidden"}
                  </span>
                ),
              },
            ]}
          />
          <div className="hidden overflow-x-auto sm:block">
          <table className="w-full min-w-[520px] text-left">
            <thead>
              <tr className="border-b border-line bg-[#faf8f4]">
                {["Subcategory", "Parent", "Slug", "Status"].map((header) => (
                  <th key={header} scope="col" className="px-3 py-2.5 text-[9.5px] font-medium uppercase tracking-[0.14em] text-muted">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {subcategories.map((child) => (
                <tr key={child._id} className="border-b border-line/60">
                  <td className="px-3 py-2.5 text-[12.5px]">{child.name}</td>
                  <td className="px-3 py-2.5 text-[11.5px] text-muted">{child.parentName}</td>
                  <td className="px-3 py-2.5 text-[11px] text-muted">{child.slug}</td>
                  <td className="px-3 py-2.5">
                    <span
                      className={cn(
                        "px-2 py-0.5 text-[9.5px] uppercase tracking-[0.1em]",
                        child.isActive ? "bg-emerald-50 text-emerald-800" : "bg-beige text-ink-soft",
                      )}
                    >
                      {child.isActive ? "Visible" : "Hidden"}
                    </span>
                  </td>
                </tr>
              ))}
              {subcategories.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-3 py-12 text-center text-[12.5px] text-muted">
                    No subcategories yet — set a “Parent category” when editing a category.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
          </div>
        </div>
      ) : null}

      {tab === "collections" ? (
        <div className="space-y-3">
          {visibleCollections.map((row) => (
            <div key={row._id} className="border border-line bg-white/70 p-4">
              <div className="flex flex-wrap items-start gap-4">
                <div className="relative h-24 w-20 shrink-0 overflow-hidden bg-beige">
                  {row.image ? (
                    <Image src={row.image} alt="" fill sizes="80px" className="object-cover" />
                  ) : (
                    <span className="flex h-full items-center justify-center text-[10px] text-muted">No image</span>
                  )}
                </div>
                <div className="min-w-0 flex-1 basis-full sm:basis-64">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <AdminField label="Name">
                      <input className={adminInput} value={row.name} onChange={(event) => patchCollection(row._id, { name: event.target.value })} />
                    </AdminField>
                    <AdminField label="Slug">
                      <input className={`${adminInput} bg-beige/40`} value={row.slug} readOnly />
                    </AdminField>
                    <AdminField label="Shop">
                      <select
                        className={adminInput}
                        value={row.section ?? "both"}
                        onChange={(event) => patchCollection(row._id, { section: event.target.value as "men" | "women" | "both" })}
                      >
                        {SHOP_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>{option.label}</option>
                        ))}
                      </select>
                    </AdminField>
                    <AdminField label="Short description" className="sm:col-span-2">
                      <input
                        className={adminInput}
                        value={row.description}
                        maxLength={160}
                        onChange={(event) => patchCollection(row._id, { description: event.target.value })}
                      />
                    </AdminField>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-4">
                    <div className="border border-line bg-white px-2 py-1">
                      <AdminToggle checked={row.isActive} onChange={(value) => patchCollection(row._id, { isActive: value })} label="Visible" />
                    </div>
                    <div className="border border-line bg-white px-2 py-1">
                      <AdminToggle checked={row.featured} onChange={(value) => patchCollection(row._id, { featured: value })} label="Featured" />
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => saveCollection(row)}
                  disabled={savingId === row._id}
                  className="flex shrink-0 items-center gap-1.5 rounded-full bg-ink px-3.5 py-1.5 text-[10.5px] uppercase tracking-[0.1em] text-ivory hover:bg-brown-dark disabled:opacity-60"
                >
                  {savingId === row._id ? <Loader2 size={11} className="animate-spin" /> : <Save size={11} />}
                  Save
                </button>
              </div>
              <div className="mt-4 border-t border-line pt-4">
                <p className="mb-2 text-[10px] uppercase tracking-[0.14em] text-muted">Collection image</p>
                <ImageUploader
                  images={row.image ? [row.image] : []}
                  single
                  folder="collections"
                  onChange={(images) => patchCollection(row._id, { image: images[0] ?? "" })}
                />
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
