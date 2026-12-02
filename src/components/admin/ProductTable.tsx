"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Copy, Eye, EyeOff, ExternalLink, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { ConfirmDialog } from "@/components/admin/ui";
import { formatBDT, formatDate, cn } from "@/lib/utils";

export interface AdminProductRow {
  _id: string;
  name: string;
  slug: string;
  sku: string;
  price: number;
  compareAtPrice?: number;
  stock: number;
  status: "draft" | "published";
  isFeatured: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  images: string[];
  category?: { name?: string } | null;
  createdAt: string;
}

export function ProductTable({
  categories,
  collections,
}: {
  categories: { _id: string; name: string; slug: string }[];
  collections: { _id: string; name: string; slug: string }[];
}) {
  const router = useRouter();
  const [refreshKey, setRefreshKey] = useState(0);
  const [statusFilter, setStatusFilter] = useState("");
  // Dashboard "low stock" shortcut deep-links to /admin/products?stock=low
  const lowStock = useSearchParams().get("stock") === "low";
  const [categoryFilter, setCategoryFilter] = useState("");
  const [confirm, setConfirm] = useState<{ id: string; name: string } | null>(null);
  const [busy, setBusy] = useState(false);

  function reload() {
    setRefreshKey((k) => k + 1);
    router.refresh();
  }

  async function toggleStatus(product: AdminProductRow) {
    const next = product.status === "published" ? "draft" : "published";
    const res = await fetch(`/api/admin/products/${product._id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    if (res.ok) {
      toast.success(next === "published" ? "Product published." : "Product unpublished.");
      reload();
    } else {
      toast.error("Could not update the product.");
    }
  }

  async function duplicate(product: AdminProductRow) {
    const res = await fetch(`/api/admin/products/${product._id}/duplicate`, { method: "POST" });
    const json = (await res.json()) as { ok: boolean; error?: string };
    if (json.ok) {
      toast.success("Product duplicated as a draft.");
      reload();
    } else {
      toast.error(json.error ?? "Could not duplicate the product.");
    }
  }

  async function remove() {
    if (!confirm) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/products/${confirm.id}`, { method: "DELETE" });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!json.ok) throw new Error(json.error ?? "Delete failed.");
      toast.success("Product deleted.");
      setConfirm(null);
      reload();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Delete failed.");
    } finally {
      setBusy(false);
    }
  }

  const columns: Column<AdminProductRow>[] = [
    {
      header: "Product",
      cell: (row) => (
        <div className="flex items-center gap-2.5">
          <div className="relative h-12 w-10 shrink-0 overflow-hidden bg-beige">
            {row.images?.[0] ? (
              <Image src={row.images[0]} alt="" fill sizes="40px" className="object-cover" />
            ) : null}
          </div>
          <div className="min-w-0">
            <Link href={`/admin/products/${row._id}`} className="block truncate text-[12.5px] font-medium hover:text-brown">
              {row.name}
            </Link>
            <p className="text-[10.5px] text-muted">{row.sku} · {row.category?.name ?? "—"}</p>
          </div>
        </div>
      ),
    },
    {
      header: "Price",
      cell: (row) => (
        <div>
          <span className="text-[12.5px]">{formatBDT(row.price)}</span>
          {row.compareAtPrice && row.compareAtPrice > row.price ? (
            <span className="ml-1.5 text-[10.5px] text-muted line-through">{formatBDT(row.compareAtPrice)}</span>
          ) : null}
        </div>
      ),
    },
    {
      header: "Stock",
      cell: (row) => (
        <span
          className={cn(
            "text-[12px]",
            row.stock <= 0 ? "text-red-700" : row.stock <= 5 ? "text-amber-700" : "text-ink-soft",
          )}
        >
          {row.stock}
        </span>
      ),
    },
    {
      header: "Status",
      cell: (row) => (
        <button
          type="button"
          onClick={() => toggleStatus(row)}
          className={cn(
            "inline-flex items-center gap-1 border px-2 py-0.5 text-[9.5px] uppercase tracking-[0.1em] transition-colors",
            row.status === "published"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-line bg-beige text-ink-soft",
          )}
        >
          {row.status === "published" ? <Eye size={9} /> : <EyeOff size={9} />}
          {row.status}
        </button>
      ),
    },
    {
      header: "Flags",
      cell: (row) => (
        <div className="flex flex-wrap gap-1">
          {row.isNewArrival ? <span className="bg-beige px-1.5 py-0.5 text-[8.5px] uppercase tracking-[0.08em]">New</span> : null}
          {row.isBestSeller ? <span className="bg-beige px-1.5 py-0.5 text-[8.5px] uppercase tracking-[0.08em]">Best</span> : null}
          {row.isFeatured ? <span className="bg-beige px-1.5 py-0.5 text-[8.5px] uppercase tracking-[0.08em]">Feat</span> : null}
        </div>
      ),
    },
    { header: "Updated", cell: (row) => <span className="text-[11px] text-muted">{formatDate(row.createdAt)}</span> },
    {
      header: "Actions",
      className: "text-right",
      cell: (row) => (
        <div className="flex items-center justify-end gap-1">
          <Link
            href={`/admin/products/${row._id}`}
            aria-label={`Edit ${row.name}`}
            className="-m-1 p-2.5 text-muted hover:text-ink sm:m-0 sm:p-1.5"
          >
            <Pencil size={13} />
          </Link>
          <button type="button" onClick={() => duplicate(row)} aria-label="Duplicate" className="-m-1 p-2.5 text-muted hover:text-ink sm:m-0 sm:p-1.5">
            <Copy size={13} />
          </button>
          <Link
            href={`/product/${row.slug}`}
            target="_blank"
            aria-label="View on storefront"
            className="-m-1 p-2.5 text-muted hover:text-ink sm:m-0 sm:p-1.5"
          >
            <ExternalLink size={13} />
          </Link>
          <button
            type="button"
            onClick={() => setConfirm({ id: row._id, name: row.name })}
            aria-label={`Delete ${row.name}`}
            className="-m-1 p-2.5 text-muted hover:text-red-700 sm:m-0 sm:p-1.5"
          >
            <Trash2 size={13} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <>
      <DataTable<AdminProductRow>
        endpoint="/api/admin/products"
        columns={columns}
        searchPlaceholder="Search by name, SKU or tag…"
        refreshKey={refreshKey}
        extraParams={{
          ...(statusFilter ? { status: statusFilter } : {}),
          ...(categoryFilter ? { category: categoryFilter } : {}),
          ...(lowStock ? { stock: "low" } : {}),
        }}
        filters={
          <>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter by status"
              className="border border-line bg-white px-2.5 py-2 text-[11.5px] outline-none focus:border-brown"
            >
              <option value="">All statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              aria-label="Filter by category"
              className="border border-line bg-white px-2.5 py-2 text-[11.5px] outline-none focus:border-brown"
            >
              <option value="">All categories</option>
              {categories.map((category) => (
                <option key={category._id} value={category._id}>{category.name}</option>
              ))}
            </select>
            <span className="hidden items-center gap-1 text-[10.5px] text-muted sm:flex">
              <MoreHorizontal size={12} /> {collections.length} collections
            </span>
          </>
        }
      />
      <ConfirmDialog
        open={Boolean(confirm)}
        title="Delete product?"
        message={`“${confirm?.name}” will be permanently removed. This cannot be undone.`}
        onConfirm={remove}
        onCancel={() => setConfirm(null)}
        loading={busy}
      />
    </>
  );
}
