"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowUpRight, CheckCircle2, Loader2, Pencil, Phone, Plus, Trash2, Truck,
} from "lucide-react";
import { toast } from "sonner";
import {
  AdminField, AdminToggle, ConfirmDialog, Modal, adminInput,
} from "@/components/admin/ui";
import { formatBDT, formatDate, cn } from "@/lib/utils";

export interface CourierRow {
  _id: string;
  name: string;
  logo: string;
  phone: string;
  website: string;
  trackingUrlPattern: string;
  deliveryCharge: number;
  codCharge: number;
  coverage: string;
  notes: string;
  isActive: boolean;
  order: number;
  /** Parcels handed over through this partner. */
  sentCount: number;
  /** What those parcels cost the shop in courier charges. */
  totalSpend: number;
}

export interface PendingParcel {
  orderId: string;
  orderNumber: string;
  customer: string;
  city: string;
  total: number;
}

export interface CourierShipment {
  orderId: string;
  orderNumber: string;
  customer: string;
  courier: string;
  trackingCode: string;
  trackingUrl: string;
  total: number;
  deliveryCharge: number;
  handedAt: string;
  status: string;
}

/**
 * Admin → Couriers.
 *
 * Two halves, because the owner asked for both: the **partners** he delivers with (add once, edit any
 * time, switch off when unused) and a **live ledger** of every parcel already handed over, with the
 * courier cost per order so the accounts can be reconciled from this one screen.
 */
export function CourierManager({
  couriers,
  shipments,
  totals,
  pending,
}: {
  couriers: CourierRow[];
  shipments: CourierShipment[];
  totals: { parcels: number; spend: number };
  pending: PendingParcel[];
}) {
  const router = useRouter();
  const [form, setForm] = useState<Partial<CourierRow> | null>(null);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState<CourierRow | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  /** One click from the queue: book the parcel with the chosen partner. */
  async function handOver(parcel: PendingParcel, courier: CourierRow) {
    setBusyId(`${parcel.orderId}:${courier._id}`);
    try {
      const res = await fetch(`/api/admin/orders/${parcel.orderId}/courier`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ partner: courier._id }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!json.ok) throw new Error(json.error ?? "Could not hand the parcel over.");
      toast.success(`${parcel.orderNumber} handed to ${courier.name}.`);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not hand the parcel over.");
    } finally {
      setBusyId(null);
    }
  }

  function edit(courier?: CourierRow) {
    setErrors({});
    setForm(
      courier
        ? { ...courier }
        : {
            name: "",
            logo: "",
            phone: "",
            website: "",
            trackingUrlPattern: "",
            deliveryCharge: 0,
            codCharge: 0,
            coverage: "",
            notes: "",
            isActive: true,
            order: 0,
          },
    );
  }

  async function save() {
    if (!form) return;
    if (!form.name?.trim()) {
      setErrors({ name: "Give the courier a name." });
      return;
    }
    setSaving(true);
    setErrors({});
    try {
      const isEdit = Boolean(form._id);
      const res = await fetch(`/api/admin/couriers${isEdit ? `/${form._id}` : ""}`, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name?.trim(),
          logo: form.logo ?? "",
          phone: form.phone ?? "",
          website: form.website ?? "",
          trackingUrlPattern: form.trackingUrlPattern ?? "",
          deliveryCharge: Number(form.deliveryCharge ?? 0),
          codCharge: Number(form.codCharge ?? 0),
          coverage: form.coverage ?? "",
          notes: form.notes ?? "",
          isActive: form.isActive ?? true,
          order: Number(form.order ?? 0),
        }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string; fieldErrors?: Record<string, string> };
      if (!json.ok) {
        if (json.fieldErrors) setErrors(json.fieldErrors);
        throw new Error(json.error ?? "Could not save the courier.");
      }
      toast.success(isEdit ? "Courier updated." : "Courier added.");
      setForm(null);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the courier.");
    } finally {
      setSaving(false);
    }
  }

  async function toggle(courier: CourierRow) {
    const res = await fetch(`/api/admin/couriers/${courier._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !courier.isActive }),
    });
    if (res.ok) {
      toast.success(courier.isActive ? `${courier.name} is off.` : `${courier.name} is on.`);
      router.refresh();
    } else {
      toast.error("Could not update the courier.");
    }
  }

  async function remove() {
    if (!confirm) return;
    const res = await fetch(`/api/admin/couriers/${confirm._id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Courier deleted.");
      setConfirm(null);
      router.refresh();
    } else {
      toast.error("Could not delete the courier.");
    }
  }

  return (
    <div className="space-y-8">
      {/* ── Ledger summary ── */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <Stat label="Couriers" value={String(couriers.length)} note={`${couriers.filter((c) => c.isActive).length} active`} />
        <Stat label="Parcels sent" value={String(totals.parcels)} note="handed over so far" />
        <Stat label="Courier spend" value={formatBDT(totals.spend)} note="on those parcels" />
      </div>

      {/* ── Partners ── */}
      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl">Courier partners</h2>
            <p className="mt-1 text-[12px] text-muted">
              Add the services you deliver with once. Each order can then be handed over in one click
              from its order screen.
            </p>
          </div>
          <button
            type="button"
            onClick={() => edit()}
            className="inline-flex items-center gap-2 bg-ink px-4 py-2 text-[11px] uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-brown-dark"
          >
            <Plus size={13} /> Add courier
          </button>
        </div>

        {couriers.length === 0 ? (
          <div className="border border-dashed border-line py-16 text-center">
            <Truck size={22} className="mx-auto text-muted" strokeWidth={1.4} />
            <p className="mt-3 font-serif text-lg">No courier yet</p>
            <p className="mt-1 text-[12.5px] text-muted">
              Add Steadfast, Pathao, Sundarban, RedX — or your own rider — and every order can be
              handed over from here.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {["Steadfast", "Pathao", "Sundarban", "RedX", "Own rider"].map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => {
                    setForm({
                      name: suggestion,
                      logo: "",
                      phone: "",
                      website: "",
                      trackingUrlPattern: "",
                      deliveryCharge: 0,
                      codCharge: 0,
                      coverage: "",
                      notes: "",
                      isActive: true,
                      order: 0,
                    });
                  }}
                  className="border border-line px-3 py-1.5 text-[11px] text-ink-soft transition-colors hover:border-ink"
                >
                  + {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {couriers.map((courier) => (
              <div
                key={courier._id}
                className={cn(
                  "flex flex-col border bg-white/70 p-4",
                  courier.isActive ? "border-line" : "border-line/60 bg-white/40 opacity-70",
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-line/70 bg-white">
                      {courier.logo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={courier.logo} alt="" className="h-5 w-auto object-contain" />
                      ) : (
                        <Truck size={15} strokeWidth={1.5} className="text-brown" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium">{courier.name}</p>
                      <p className="text-[10.5px] uppercase tracking-[0.1em] text-muted">
                        {courier.isActive ? "Active" : "Paused"}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => edit(courier)}
                      aria-label={`Edit ${courier.name}`}
                      className="border border-line p-1.5 text-ink-soft transition-colors hover:border-ink hover:text-ink"
                    >
                      <Pencil size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirm(courier)}
                      aria-label={`Delete ${courier.name}`}
                      className="border border-line p-1.5 text-ink-soft transition-colors hover:border-red-300 hover:text-red-700"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>

                <dl className="mt-3 space-y-1 text-[11.5px] text-muted">
                  {courier.phone ? (
                    <div className="flex items-center gap-1.5">
                      <Phone size={11} /> {courier.phone}
                    </div>
                  ) : null}
                  {courier.coverage ? <p>{courier.coverage}</p> : null}
                  <div className="flex flex-wrap gap-x-4 pt-1 text-ink-soft">
                    <span>Delivery {formatBDT(courier.deliveryCharge)}</span>
                    <span>COD fee {formatBDT(courier.codCharge)}</span>
                  </div>
                </dl>

                <div className="mt-3 flex items-center justify-between border-t border-line/70 pt-2.5 text-[11px]">
                  <span className="text-muted">
                    {courier.sentCount} parcel{courier.sentCount === 1 ? "" : "s"} ·{" "}
                    {formatBDT(courier.totalSpend)}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggle(courier)}
                    className="text-[10.5px] uppercase tracking-[0.1em] text-ink-soft underline decoration-line underline-offset-2 hover:text-ink"
                  >
                    {courier.isActive ? "Pause" : "Activate"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ── Waiting to be handed over ── */}
      {couriers.some((courier) => courier.isActive) ? (
        <section className="mt-9">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-serif text-xl">Waiting to go out</h2>
              <p className="mt-1 text-[12px] text-muted">
                Confirmed and processing orders with no courier yet — one click books the parcel.
              </p>
            </div>
            <span className="text-[11px] uppercase tracking-[0.12em] text-muted">
              {pending.length} parcel{pending.length === 1 ? "" : "s"}
            </span>
          </div>

          {pending.length === 0 ? (
            <p className="mt-4 border border-dashed border-line py-10 text-center text-[12.5px] text-muted">
              Nothing waiting — every open order already has a courier.
            </p>
          ) : (
            <>
            <ul className="mt-4 divide-y divide-line/60 border border-line bg-white/70 sm:hidden">
              {pending.map((parcel) => (
                <li key={parcel.orderId} className="p-3">
                  <div className="flex items-start justify-between gap-3">
                    <Link href={`/admin/orders/${parcel.orderId}`} className="text-[12.5px] font-medium hover:text-brown">
                      {parcel.orderNumber}
                    </Link>
                    <span className="text-[12px] font-medium">{formatBDT(parcel.total)}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted">
                    {parcel.customer} · {parcel.city}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {couriers
                      .filter((courier) => courier.isActive)
                      .map((courier) => (
                        <button
                          key={courier._id}
                          type="button"
                          disabled={busyId !== null}
                          onClick={() => handOver(parcel, courier)}
                          className="border border-line bg-white px-2.5 py-1.5 text-[10.5px] uppercase tracking-[0.1em] text-ink-soft transition-colors hover:border-ink hover:text-ink disabled:opacity-50"
                        >
                          {busyId === `${parcel.orderId}:${courier._id}` ? "Sending…" : `→ ${courier.name}`}
                        </button>
                      ))}
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-4 hidden overflow-x-auto border border-line bg-white/70 sm:block">
              <table className="w-full min-w-[720px] text-left text-[12px]">
                <thead className="border-b border-line text-[10px] uppercase tracking-[0.12em] text-muted">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Order</th>
                    <th className="px-4 py-2.5 font-medium">Customer</th>
                    <th className="px-4 py-2.5 font-medium">City</th>
                    <th className="px-4 py-2.5 text-right font-medium">Value</th>
                    <th className="px-4 py-2.5 text-right font-medium">Hand to</th>
                  </tr>
                </thead>
                <tbody>
                  {pending.map((parcel) => (
                    <tr key={parcel.orderId} className="border-b border-line/60 last:border-0">
                      <td className="px-4 py-2.5">
                        <Link href={`/admin/orders/${parcel.orderId}`} className="hover:text-brown">
                          {parcel.orderNumber}
                        </Link>
                      </td>
                      <td className="px-4 py-2.5 text-ink-soft">{parcel.customer}</td>
                      <td className="px-4 py-2.5 text-muted">{parcel.city}</td>
                      <td className="px-4 py-2.5 text-right">{formatBDT(parcel.total)}</td>
                      <td className="px-4 py-2.5">
                        <div className="flex flex-wrap justify-end gap-1.5">
                          {couriers
                            .filter((courier) => courier.isActive)
                            .map((courier) => (
                              <button
                                key={courier._id}
                                type="button"
                                disabled={busyId !== null}
                                onClick={() => handOver(parcel, courier)}
                                className="border border-line bg-white px-2 py-1 text-[10.5px] uppercase tracking-[0.1em] text-ink-soft transition-colors hover:border-ink hover:text-ink disabled:opacity-50"
                              >
                                {busyId === `${parcel.orderId}:${courier._id}` ? "Sending…" : courier.name}
                              </button>
                            ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}
        </section>
      ) : null}

      {/* ── Ledger ── */}
      <section>
        <h2 className="font-serif text-xl">Hand-over ledger</h2>
        <p className="mt-1 text-[12px] text-muted">
          Every parcel that has left the studio, newest first — the courier, the tracking code and what
          it cost, so the month&apos;s accounts can be settled from this table.
        </p>

        {shipments.length === 0 ? (
          <p className="mt-4 border border-dashed border-line py-10 text-center text-[12.5px] text-muted">
            Nothing handed over yet. Open an order and use “Hand to courier”.
          </p>
        ) : (
          <>
          <ul className="mt-4 divide-y divide-line/60 border border-line bg-white/70 sm:hidden">
            {shipments.map((shipment) => (
              <li key={shipment.orderId} className="p-3">
                <div className="flex items-start justify-between gap-3">
                  <Link href={`/admin/orders/${shipment.orderId}`} className="text-[12.5px] font-medium hover:text-brown">
                    {shipment.orderNumber}
                  </Link>
                  <span className="text-[12px] font-medium">{formatBDT(shipment.deliveryCharge)}</span>
                </div>
                <p className="mt-0.5 text-[11px] text-muted">
                  {shipment.customer} · {formatDate(shipment.handedAt)}
                </p>
                <p className="mt-1 text-[11px] text-ink-soft">
                  {shipment.courier} · {shipment.trackingCode}
                </p>
              </li>
            ))}
          </ul>
          <div className="mt-4 hidden overflow-x-auto border border-line bg-white/70 sm:block">
            <table className="w-full min-w-[720px] text-left text-[12px]">
              <thead className="border-b border-line text-[10px] uppercase tracking-[0.12em] text-muted">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Order</th>
                  <th className="px-4 py-2.5 font-medium">Customer</th>
                  <th className="px-4 py-2.5 font-medium">Courier</th>
                  <th className="px-4 py-2.5 font-medium">Tracking</th>
                  <th className="px-4 py-2.5 font-medium">Handed</th>
                  <th className="px-4 py-2.5 text-right font-medium">Courier cost</th>
                </tr>
              </thead>
              <tbody>
                {shipments.map((shipment) => (
                  <tr key={shipment.orderId} className="border-b border-line/60 last:border-0">
                    <td className="px-4 py-2.5">
                      <Link href={`/admin/orders/${shipment.orderId}`} className="hover:text-brown">
                        {shipment.orderNumber}
                      </Link>
                      <span className="ml-2 text-[10px] uppercase tracking-[0.08em] text-muted">
                        {shipment.status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-ink-soft">{shipment.customer}</td>
                    <td className="px-4 py-2.5">{shipment.courier}</td>
                    <td className="px-4 py-2.5">
                      {shipment.trackingUrl ? (
                        <a
                          href={shipment.trackingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 underline decoration-line underline-offset-2 hover:text-brown"
                        >
                          {shipment.trackingCode} <ArrowUpRight size={11} />
                        </a>
                      ) : (
                        shipment.trackingCode
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-muted">{formatDate(shipment.handedAt)}</td>
                    <td className="px-4 py-2.5 text-right">{formatBDT(shipment.deliveryCharge)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </section>

      {/* ── Add / edit ── */}
      <Modal
        open={Boolean(form)}
        onClose={() => setForm(null)}
        title={form?._id ? "Edit courier" : "Add courier"}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <AdminField label="Courier name *" error={errors.name} className="sm:col-span-2">
            <input
              className={adminInput}
              value={form?.name ?? ""}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              placeholder="Steadfast Courier"
            />
          </AdminField>
          <AdminField label="Phone / hotline" hint="Shown on the order screen when you hand over.">
            <input
              className={adminInput}
              value={form?.phone ?? ""}
              onChange={(event) => setForm({ ...form, phone: event.target.value })}
              placeholder="09610-123456"
            />
          </AdminField>
          <AdminField label="Delivery charge (৳)" hint="What this courier bills you per parcel.">
            <input
              type="number"
              min={0}
              className={adminInput}
              value={form?.deliveryCharge ?? 0}
              onChange={(event) => setForm({ ...form, deliveryCharge: Number(event.target.value) })}
            />
          </AdminField>
          <AdminField label="COD fee (৳)" hint="What the courier keeps on a cash-on-delivery parcel.">
            <input
              type="number"
              min={0}
              className={adminInput}
              value={form?.codCharge ?? 0}
              onChange={(event) => setForm({ ...form, codCharge: Number(event.target.value) })}
            />
          </AdminField>
          <AdminField label="Tracking link pattern" hint="Use {code} where the tracking number goes.">
            <input
              className={adminInput}
              value={form?.trackingUrlPattern ?? ""}
              onChange={(event) => setForm({ ...form, trackingUrlPattern: event.target.value })}
              placeholder="https://steadfast.com.bd/t/{code}"
            />
          </AdminField>
          <AdminField label="Website">
            <input
              className={adminInput}
              value={form?.website ?? ""}
              onChange={(event) => setForm({ ...form, website: event.target.value })}
              placeholder="https://steadfast.com.bd"
            />
          </AdminField>
          <AdminField label="Logo URL (optional)">
            <input
              className={adminInput}
              value={form?.logo ?? ""}
              onChange={(event) => setForm({ ...form, logo: event.target.value })}
              placeholder="/uploads/steadfast.png"
            />
          </AdminField>
          <AdminField label="Coverage" hint="Where this partner delivers, in your words.">
            <input
              className={adminInput}
              value={form?.coverage ?? ""}
              onChange={(event) => setForm({ ...form, coverage: event.target.value })}
              placeholder="All Bangladesh · 24–48h"
            />
          </AdminField>
          <AdminField label="Sort order" hint="Lower numbers appear first.">
            <input
              type="number"
              className={adminInput}
              value={form?.order ?? 0}
              onChange={(event) => setForm({ ...form, order: Number(event.target.value) })}
            />
          </AdminField>
          <AdminField label="Notes" className="sm:col-span-2">
            <textarea
              rows={2}
              className={adminInput}
              value={form?.notes ?? ""}
              onChange={(event) => setForm({ ...form, notes: event.target.value })}
              placeholder="Pickup before 4pm, merchant id 1234…"
            />
          </AdminField>
          <div className="border border-line bg-white px-2 py-1 sm:col-span-2">
            <AdminToggle
              checked={form?.isActive ?? true}
              onChange={(value) => setForm({ ...form, isActive: value })}
              label="Available when handing an order over"
            />
          </div>
        </div>

        <div className="mt-4 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setForm(null)}
            className="border border-line px-4 py-2 text-[11px] uppercase tracking-[0.12em] text-ink-soft hover:border-ink"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="inline-flex items-center gap-2 bg-ink px-4 py-2 text-[11px] uppercase tracking-[0.12em] text-ivory disabled:opacity-60"
          >
            {saving ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle2 size={12} />}
            Save courier
          </button>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirm)}
        onConfirm={remove}
        onCancel={() => setConfirm(null)}
        title={`Delete ${confirm?.name ?? "courier"}?`}
        message="Orders already handed over keep their record; the partner simply disappears from the picker."
        confirmLabel="Delete"
      />
    </div>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="border border-line bg-white/70 px-3 py-2.5 sm:px-4 sm:py-3">
      <p className="text-[8.5px] uppercase tracking-[0.12em] text-muted sm:text-[9.5px] sm:tracking-[0.16em]">{label}</p>
      <p className="mt-1 font-serif text-xl">{value}</p>
      <p className="text-[10.5px] text-muted">{note}</p>
    </div>
  );
}

