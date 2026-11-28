"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { adminInput } from "@/components/admin/ui";
import { cn } from "@/lib/utils";

const FLOW = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "returned"];

export function OrderStatusPanel({
  orderId,
  currentStatus,
  currentPayment,
  adminNotes,
}: {
  orderId: string;
  currentStatus: string;
  currentPayment: string;
  adminNotes: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(currentStatus);
  const [payment, setPayment] = useState(currentPayment);
  const [note, setNote] = useState("");
  const [notes, setNotes] = useState(adminNotes);
  const [saving, setSaving] = useState(false);
  const [savingNotes, setSavingNotes] = useState(false);

  async function updateStatus(nextStatus?: string) {
    setSaving(true);
    const outgoing = nextStatus ?? status;
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: outgoing, paymentStatus: payment, note }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!json.ok) throw new Error(json.error ?? "Could not update the order.");
      if (nextStatus) setStatus(nextStatus);
      toast.success(nextStatus ? "Customer notified — order confirmed." : "Order updated.");
      setNote("");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update the order.");
    } finally {
      setSaving(false);
    }
  }

  async function saveNotes() {
    setSavingNotes(true);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}?mode=notes`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminNotes: notes }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!json.ok) throw new Error(json.error ?? "Could not save notes.");
      toast.success("Internal notes saved.");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save notes.");
    } finally {
      setSavingNotes(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="border border-line bg-white/70 p-4">
        <p className="mb-2 text-[10.5px] font-medium uppercase tracking-[0.14em] text-muted">Update status</p>
        <div className="flex flex-wrap gap-1.5">
          {FLOW.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setStatus(option)}
              className={cn(
                "border px-2.5 py-1 text-[10.5px] uppercase tracking-[0.08em] transition-colors",
                status === option ? "border-ink bg-ink text-ivory" : "border-line text-ink-soft hover:border-ink",
              )}
            >
              {option}
            </button>
          ))}
        </div>

        <div className="mt-3 grid gap-2">
          <select
            value={payment}
            onChange={(event) => setPayment(event.target.value)}
            aria-label="Payment status"
            className={adminInput}
          >
            <option value="unpaid">Payment: Unpaid</option>
            <option value="paid">Payment: Paid</option>
            <option value="refunded">Payment: Refunded</option>
          </select>
          <input
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Optional note for the timeline (visible to admins)"
            className={adminInput}
          />
        </div>

        <button
          type="button"
          onClick={() => void updateStatus()}
          disabled={saving || (status === currentStatus && payment === currentPayment)}
          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full bg-ink py-2.5 text-[11px] uppercase tracking-[0.12em] text-ivory hover:bg-brown-dark disabled:opacity-40"
        >
          {saving ? <Loader2 size={12} className="animate-spin" /> : null}
          Save status
        </button>
        {/* One click: move a pending order to confirmed and notify the customer. */}
        {currentStatus === "pending" ? (
          <button
            type="button"
            onClick={() => {
              setStatus("confirmed");
              void updateStatus("confirmed");
            }}
            disabled={saving}
            className="mt-2 flex w-full items-center justify-center gap-1.5 border border-emerald-700/40 bg-emerald-50 py-2.5 text-[11px] uppercase tracking-[0.12em] text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
          >
            {saving ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
            Approve order &amp; notify customer
          </button>
        ) : null}

        {["cancelled", "returned"].includes(status) && status !== currentStatus ? (
          <p className="mt-2 text-[10.5px] leading-relaxed text-amber-800">
            Cancelling or returning restores the reserved stock for this order.
          </p>
        ) : null}
      </div>

      <div className="border border-line bg-white/70 p-4">
        <p className="mb-2 text-[10.5px] font-medium uppercase tracking-[0.14em] text-muted">Internal notes</p>
        <textarea
          rows={4}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="Notes for your team — not shown to the customer."
          className={adminInput}
        />
        <button
          type="button"
          onClick={saveNotes}
          disabled={savingNotes}
          className="mt-2 flex items-center gap-1.5 border border-line px-3 py-1.5 text-[10.5px] uppercase tracking-[0.1em] hover:border-ink disabled:opacity-50"
        >
          {savingNotes ? <Loader2 size={11} className="animate-spin" /> : null}
          Save notes
        </button>
      </div>
    </div>
  );
}
