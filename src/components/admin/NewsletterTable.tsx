"use client";

import { Download } from "lucide-react";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { formatDate } from "@/lib/utils";

interface SubscriberRow {
  _id: string;
  email: string;
  isActive: boolean;
  createdAt: string;
}

export function NewsletterTable() {
  const columns: Column<SubscriberRow>[] = [
    { header: "Email", cell: (row) => <span className="text-[12.5px]">{row.email}</span> },
    {
      header: "Status",
      cell: (row) => (
        <span className={`px-2 py-0.5 text-[9.5px] uppercase tracking-[0.1em] ${row.isActive ? "bg-emerald-50 text-emerald-800" : "bg-beige text-ink-soft"}`}>
          {row.isActive ? "Subscribed" : "Unsubscribed"}
        </span>
      ),
    },
    { header: "Joined", cell: (row) => <span className="text-[11.5px] text-muted">{formatDate(row.createdAt)}</span> },
  ];

  return (
    <div>
      <div className="mb-3 flex justify-end">
        <a
          href="/api/admin/newsletter/export"
          className="flex items-center gap-1.5 border border-line bg-white px-3.5 py-2 text-[11px] uppercase tracking-[0.1em] hover:border-ink"
        >
          <Download size={12} /> Export CSV
        </a>
      </div>
      <DataTable<SubscriberRow>
        endpoint="/api/admin/newsletter"
        columns={columns}
        searchPlaceholder="Search subscribers…"
        emptyMessage="No subscribers yet."
      />
    </div>
  );
}
