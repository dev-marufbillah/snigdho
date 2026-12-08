"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Download, Loader2, Printer, Truck } from "lucide-react";
import { toast } from "sonner";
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
  courier?: { name?: string; trackingCode?: string; trackingUrl?: string; handedAt?: string } | null;
}

type Partner = { _id: string; name: string; deliveryCharge: number };

/** Parcels that can still be handed over — delivered / cancelled ones cannot. */
const CAN_SHIP = ["pending", "confirmed", "processing", "shipped"];

const STATUSES = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "returned"];

export function OrdersTable() {
  const router = useRouter();
  const [status, setStatus] = useState("");
  const [partners, setPartners] = useState<Partner[]>([]);
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  /**
   * One click from the list: book the parcel with the chosen partner. No modal, no page change —
   * the row updates in place, so a morning's orders can be dispatched without opening each one.
   */
  async function handOver(row: OrderRow, partner: Partner) {
    setBusy(`${row._id}:${partner._id}`);
    setDone(null);
    try {
      const res = await fetch(`/api/admin/orders/${row._id}/courier`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ partner: partner._id }),
      });
      const json = (await res.json()) as { ok: boolean; data?: { trackingCode?: string }; error?: string };
      if (!json.ok) throw new Error(json.error ?? "Could not hand the parcel over.");
      setDone(row._id);
      toast.success(`${row.orderNumber} → ${partner.name}${json.data?.trackingCode ? ` · ${json.data.trackingCode}` : ""}`);
      setRefresh((value) => value + 1);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not hand the parcel over.");
    } finally {
      setBusy(null);
    }
  }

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
      header: "Courier",
      mobileBlock: true,
      cell: (row) => {
        const shipped = row.courier?.name;
        if (shipped) {
          return (
            <div className="text-[11.5px]">
              <p className="font-medium">{row.courier?.name}</p>
              <p className="text-[10.5px] text-muted">{row.courier?.trackingCode || "—"}</p>
              {CAN_SHIP.includes(row.status) && partners.length ? (
                <PartnerButtons row={row} compact label="Re-book" />
              ) : null}
            </div>
          );
        }
        if (!CAN_SHIP.includes(row.status)) {
          return <span className="text-[11px] text-muted">—</span>;
        }
        if (!partners.length) {
          return (
            <Link href="/admin/couriers" className="text-[10.5px] uppercase tracking-[0.1em] text-brown hover:underline">
              Add courier
            </Link>
          );
        }
        return <PartnerButtons row={row} label="" />;
      },
    },
    {
      header: "Invoice",
      className: "whitespace-nowrap",
      cell: (row) => (
        <div className="flex items-center gap-2">
          <a
            href={`/api/admin/orders/${row._id}/invoice`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 border border-line px-2 py-1 text-[10px] uppercase tracking-[0.1em] text-ink-soft transition-colors hover:border-ink hover:text-ink"
            title="Open the invoice in a new tab"
          >
            <Printer size={11} /> Print
          </a>
          <a
            href={`/api/admin/orders/${row._id}/invoice?download=1`}
            className="inline-flex items-center gap-1 border border-line px-2 py-1 text-[10px] uppercase tracking-[0.1em] text-ink-soft transition-colors hover:border-ink hover:text-ink"
            title="Download the invoice"
          >
            <Download size={11} /> PDF
          </a>
        </div>
      ),
    },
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

  function PartnerButtons({ row, label, compact }: { row: OrderRow; label?: string; compact?: boolean }) {
    const active = (partnerId: string) => busy === `${row._id}:${partnerId}`;
    return (
      <div className={label ? "mt-1.5" : ""}>
        {label ? (
          <p className="mb-1 text-[9.5px] uppercase tracking-[0.14em] text-muted">{label}</p>
        ) : null}
        <div className="flex flex-wrap gap-1">
          {partners.map((partner) => (
            <button
              key={partner._id}
              type="button"
              disabled={busy !== null}
              onClick={() => handOver(row, partner)}
              className={
                compact
                  ? "inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.08em] text-brown hover:underline disabled:opacity-50"
                  : "inline-flex items-center gap-1 border border-line bg-white px-2 py-1 text-[10px] uppercase tracking-[0.08em] text-ink-soft transition-colors hover:border-ink hover:text-ink disabled:opacity-50"
              }
              title={`Hand ${row.orderNumber} to ${partner.name}`}
            >
              {active(partner._id) ? (
                <Loader2 size={10} className="animate-spin" />
              ) : done === row._id ? (
                <Check size={10} className="text-emerald-600" />
              ) : (
                <Truck size={10} />
              )}
              {partner.name}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <DataTable<OrderRow>
      endpoint={`/api/admin/orders${status ? `?status=${status}` : ""}`}
      columns={columns}
      refreshKey={refresh}
      onData={(data) => setPartners((data.couriers as Partner[]) ?? [])}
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
