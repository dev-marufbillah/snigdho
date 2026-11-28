"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { formatBDT, formatDate, initials } from "@/lib/utils";

interface CustomerRow {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  isActive: boolean;
  createdAt: string;
  lastLoginAt?: string;
  orderCount: number;
  lifetimeValue: number;
  lastOrderAt?: string;
}

export function CustomersTable() {
  const router = useRouter();
  const [refreshKey, setRefreshKey] = useState(0);

  async function toggle(customer: CustomerRow) {
    if (!window.confirm(customer.isActive ? `Deactivate ${customer.name}?` : `Reactivate ${customer.name}?`)) return;
    const res = await fetch(`/api/admin/customers/${customer._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !customer.isActive }),
    });
    const json = (await res.json()) as { ok: boolean; data?: { isActive: boolean }; error?: string };
    if (json.ok && json.data) {
      toast.success(json.data.isActive ? "Customer activated." : "Customer deactivated.");
      setRefreshKey((key) => key + 1);
      router.refresh();
    } else {
      toast.error(json.error ?? "Could not update the customer.");
    }
  }

  const columns: Column<CustomerRow>[] = [
    {
      header: "Customer",
      cell: (row) => (
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-beige text-[10px] font-medium text-ink-soft">
            {initials(row.name)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[12.5px] font-medium">{row.name}</p>
            <p className="truncate text-[10.5px] text-muted">{row.email}</p>
          </div>
        </div>
      ),
    },
    { header: "Phone", cell: (row) => <span className="text-[12px]">{row.phone ?? "—"}</span> },
    { header: "Orders", cell: (row) => <span className="text-[12px]">{row.orderCount}</span> },
    { header: "Lifetime value", cell: (row) => <span className="text-[12.5px] font-medium">{formatBDT(row.lifetimeValue)}</span> },
    {
      header: "Last order",
      cell: (row) => <span className="text-[11.5px] text-muted">{row.lastOrderAt ? formatDate(row.lastOrderAt) : "—"}</span>,
    },
    {
      header: "Joined",
      cell: (row) => <span className="text-[11.5px] text-muted">{formatDate(row.createdAt)}</span>,
    },
    {
      header: "Status",
      cell: (row) => (
        <span
          className={`px-2 py-0.5 text-[9.5px] uppercase tracking-[0.1em] ${
            row.isActive ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800"
          }`}
        >
          {row.isActive ? "Active" : "Disabled"}
        </span>
      ),
    },
    {
      header: "",
      className: "text-right",
      cell: (row) => (
        <button
          type="button"
          onClick={() => toggle(row)}
          className="text-[10.5px] uppercase tracking-[0.1em] text-brown hover:underline"
        >
          {row.isActive ? "Deactivate" : "Activate"}
        </button>
      ),
    },
  ];

  return (
    <DataTable<CustomerRow>
      endpoint="/api/admin/customers"
      columns={columns}
      searchPlaceholder="Search name, email or phone…"
      refreshKey={refreshKey}
      emptyMessage="No customers have registered yet."
    />
  );
}
