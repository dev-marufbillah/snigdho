"use client";

import Link from "next/link";
import { useState } from "react";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { StatusPill } from "@/components/account/StatusPill";
import { formatBDT, formatDateTime } from "@/lib/utils";

interface OrderRow {
  _id: string;
  orderNumber: string;
  customer: { name: string; phone: string };
  total: number;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  createdAt: string;
  items: { quantity: number }[];
}

const STATUSES = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "returned"];

export function OrdersTable() {
  const [status, setStatus] = useState("");

  const columns: Column<OrderRow>[] = [
    {
      header: "Order",
      cell: (row) => (
        <div>
          <Link href={`/admin/orders/${row._id}`} className="text-[12.5px] font-medium hover:text-brown">
            {row.orderNumber}
          </Link>
          <p className="text-[10.5px] text-muted">{formatDateTime(row.createdAt)}</p>
        </div>
      ),
    },
    {
      header: "Customer",
      cell: (row) => (
        <div>
          <p className="text-[12px]">{row.customer.name}</p>
          <p className="text-[10.5px] text-muted">{row.customer.phone}</p>
        </div>
      ),
    },
    {
      header: "Items",
      cell: (row) => (
        <span className="text-[12px]">{row.items.reduce((sum, item) => sum + item.quantity, 0)}</span>
      ),
    },
    { header: "Total", cell: (row) => <span className="text-[12.5px] font-medium">{formatBDT(row.total)}</span> },
    {
      header: "Payment",
      cell: (row) => (
        <div>
          <p className="text-[11.5px] uppercase tracking-[0.08em]">{row.paymentMethod}</p>
          <p className="text-[10.5px] capitalize text-muted">{row.paymentStatus}</p>
        </div>
      ),
    },
    { header: "Status", cell: (row) => <StatusPill status={row.status} /> },
    {
      header: "",
      className: "text-right",
      cell: (row) => (
        <Link href={`/admin/orders/${row._id}`} className="text-[10.5px] uppercase tracking-[0.1em] text-brown hover:underline">
          Manage
        </Link>
      ),
    },
  ];

  return (
    <DataTable<OrderRow>
      endpoint={`/api/admin/orders${status ? `?status=${status}` : ""}`}
      columns={columns}
      searchPlaceholder="Search order number, name, phone or email…"
      filters={
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          aria-label="Filter by status"
          className="border border-line bg-white px-2.5 py-2 text-[11.5px] outline-none focus:border-brown"
        >
          <option value="">All statuses</option>
          {STATUSES.map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
      }
      emptyMessage="No orders match this filter."
    />
  );
}
