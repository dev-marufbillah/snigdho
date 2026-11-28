"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { formatDate } from "@/lib/utils";

interface ReviewRow {
  _id: string;
  name: string;
  rating: number;
  title?: string;
  comment: string;
  isApproved: boolean;
  createdAt: string;
  product?: { name?: string; slug?: string } | null;
}

export function ReviewsTable() {
  const router = useRouter();
  const [refreshKey, setRefreshKey] = useState(0);
  const [status, setStatus] = useState("pending");

  async function moderate(review: ReviewRow, isApproved: boolean) {
    const res = await fetch(`/api/admin/reviews/${review._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isApproved }),
    });
    if (res.ok) {
      toast.success(isApproved ? "Review approved." : "Review hidden.");
      setRefreshKey((key) => key + 1);
      router.refresh();
    } else {
      toast.error("Could not update the review.");
    }
  }

  async function remove(review: ReviewRow) {
    if (!window.confirm("Delete this review permanently?")) return;
    const res = await fetch(`/api/admin/reviews/${review._id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Review deleted.");
      setRefreshKey((key) => key + 1);
      router.refresh();
    } else {
      toast.error("Could not delete the review.");
    }
  }

  const columns: Column<ReviewRow>[] = [
    {
      header: "Review",
      cell: (row) => (
        <div className="max-w-md">
          <div className="flex items-center gap-1.5">
            <span className="flex gap-0.5">
              {Array.from({ length: 5 }).map((_, index) => (
                <Star key={index} size={10} className={index < row.rating ? "fill-brown text-brown" : "text-line"} />
              ))}
            </span>
            <span className="text-[11.5px] font-medium">{row.name}</span>
          </div>
          {row.title ? <p className="mt-1 text-[12px] font-medium">{row.title}</p> : null}
          <p className="mt-0.5 line-clamp-2 text-[11.5px] text-muted">{row.comment}</p>
        </div>
      ),
    },
    { header: "Product", cell: (row) => <span className="text-[11.5px]">{row.product?.name ?? "—"}</span> },
    { header: "Date", cell: (row) => <span className="text-[11px] text-muted">{formatDate(row.createdAt)}</span> },
    {
      header: "Status",
      cell: (row) => (
        <span className={`px-2 py-0.5 text-[9.5px] uppercase tracking-[0.1em] ${row.isApproved ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"}`}>
          {row.isApproved ? "Approved" : "Pending"}
        </span>
      ),
    },
    {
      header: "",
      className: "text-right",
      cell: (row) => (
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => moderate(row, !row.isApproved)}
            className="text-[10.5px] uppercase tracking-[0.1em] text-brown hover:underline"
          >
            {row.isApproved ? "Hide" : "Approve"}
          </button>
          <button type="button" onClick={() => remove(row)} aria-label="Delete review" className="text-muted hover:text-red-700">
            <Trash2 size={13} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <DataTable<ReviewRow>
      endpoint={`/api/admin/reviews${status ? `?status=${status}` : ""}`}
      columns={columns}
      searchPlaceholder="Search reviews…"
      refreshKey={refreshKey}
      filters={
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          aria-label="Filter reviews"
          className="border border-line bg-white px-2.5 py-2 text-[11.5px] outline-none focus:border-brown"
        >
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="">All</option>
        </select>
      }
      emptyMessage="No reviews in this view."
    />
  );
}
