"use client";

import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import { Loader2, AlertTriangle } from "lucide-react";

/* ────────────────────────────── Page header ────────────────────────────── */
export function AdminPageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3 sm:mb-6 sm:gap-4">
      <div className="min-w-0">
        <h1 className="font-serif text-[1.4rem] leading-tight text-ink sm:text-[1.6rem]">{title}</h1>
        {description ? <p className="mt-1 max-w-2xl text-[12px] leading-snug text-muted sm:text-[12.5px]">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

/* ────────────────────────────── Panel ────────────────────────────── */
export function Panel({
  title,
  description,
  actions,
  children,
  className,
  padded = true,
}: {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  padded?: boolean;
}) {
  return (
    <section className={cn("border border-line bg-white/70", className)}>
      {title || actions ? (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
          <div>
            {title ? <h2 className="text-[13px] font-medium text-ink">{title}</h2> : null}
            {description ? <p className="mt-0.5 text-[11.5px] text-muted">{description}</p> : null}
          </div>
          {actions}
        </header>
      ) : null}
      <div className={padded ? "p-4" : ""}>{children}</div>
    </section>
  );
}

/* ────────────────────────────── Stat card ────────────────────────────── */
export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "default",
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: ReactNode;
  tone?: "default" | "warning" | "success" | "danger";
}) {
  const tones: Record<string, string> = {
    default: "text-ink",
    warning: "text-amber-700",
    success: "text-emerald-700",
    danger: "text-red-700",
  };
  return (
    <div className="min-w-0 border border-line bg-white/70 p-3 sm:p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[9.5px] font-medium uppercase leading-tight tracking-[0.14em] text-muted sm:text-[10.5px] sm:tracking-[0.16em]">{label}</p>
        {icon ? <span className="shrink-0 text-muted/70">{icon}</span> : null}
      </div>
      <p className={cn("mt-2 truncate font-serif text-[1.35rem] leading-none sm:text-[1.7rem]", tones[tone])}>{value}</p>
      {hint ? <p className="mt-1.5 line-clamp-2 text-[10px] leading-snug text-muted sm:text-[11px]">{hint}</p> : null}
    </div>
  );
}

/* ────────────────────────────── Table ────────────────────────────── */
export function AdminTable({
  headers,
  children,
  empty,
  colSpan,
}: {
  headers: string[];
  children: ReactNode;
  empty?: boolean;
  colSpan?: number;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-left">
        <thead>
          <tr className="border-b border-line">
            {headers.map((header) => (
              <th
                key={header}
                scope="col"
                className="whitespace-nowrap px-3 py-2.5 text-[9.5px] font-medium uppercase tracking-[0.16em] text-muted"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {empty ? (
            <tr>
              <td colSpan={colSpan ?? headers.length} className="px-3 py-12 text-center text-[12.5px] text-muted">
                Nothing here yet.
              </td>
            </tr>
          ) : (
            children
          )}
        </tbody>
      </table>
    </div>
  );
}

/* ────────────────────────────── Mobile card list ────────────────────────────── */
export interface MobileField {
  label: string;
  value: ReactNode;
}

/**
 * Phones get one stacked card per record instead of a 6–8 column table that has
 * to be dragged sideways. Desktop keeps the real table (`hidden sm:block`).
 * Pass `mobileFields` alongside any hand-written `<table>`.
 */
export function MobileList<T extends { _id?: string }>({
  items,
  primary,
  fields,
  actions,
  className,
}: {
  items: readonly T[];
  primary: (row: T) => ReactNode;
  fields: (row: T) => MobileField[];
  actions?: (row: T) => ReactNode;
  className?: string;
}) {
  if (!items.length) return null;
  return (
    <ul className={cn("divide-y divide-line/60 border-y border-line/60 bg-white/70 sm:hidden", className)}>
      {items.map((row, index) => (
        <li key={row._id ?? index} className="p-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">{primary(row)}</div>
            {actions ? <div className="shrink-0 text-right">{actions(row)}</div> : null}
          </div>
          <dl className="mt-2 space-y-1">
            {fields(row).map((field) => (
              <div key={field.label} className="flex items-baseline justify-between gap-3">
                <dt className="shrink-0 text-[9.5px] uppercase tracking-[0.14em] text-muted">{field.label}</dt>
                <dd className="min-w-0 break-words text-right">{field.value}</dd>
              </div>
            ))}
          </dl>
        </li>
      ))}
    </ul>
  );
}

/* ────────────────────────────── Modal ────────────────────────────── */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  size?: "sm" | "md" | "lg";
}) {
  if (!open) return null;
  const widths = { sm: "max-w-md", md: "max-w-2xl", lg: "max-w-4xl" };
  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-ink/45 p-3 py-6 sm:p-4 sm:py-10">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn("w-full border border-line bg-[#faf8f4] shadow-2xl", widths[size])}
      >
        <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div>
            <h2 className="font-serif text-lg text-ink">{title}</h2>
            {description ? <p className="mt-0.5 text-[11.5px] text-muted">{description}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="text-muted transition-colors hover:text-ink"
          >
            ✕
          </button>
        </header>
        <div className="px-5 py-5">{children}</div>
      </div>
    </div>
  );
}

/* ────────────────────────────── Confirm dialog ────────────────────────────── */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Delete",
  onConfirm,
  onCancel,
  loading,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-ink/50 p-4">
      <div role="alertdialog" aria-modal="true" aria-label={title} className="w-full max-w-sm border border-line bg-[#faf8f4] p-6">
        <div className="flex items-center gap-2 text-red-800">
          <AlertTriangle size={16} />
          <h2 className="font-serif text-lg text-ink">{title}</h2>
        </div>
        <p className="mt-2 text-[12.5px] leading-relaxed text-muted">{message}</p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="border border-line px-4 py-2 text-[11.5px] uppercase tracking-[0.12em] text-ink-soft hover:border-ink"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="flex items-center gap-1.5 bg-red-800 px-4 py-2 text-[11.5px] uppercase tracking-[0.12em] text-white hover:bg-red-900 disabled:opacity-60"
          >
            {loading ? <Loader2 size={12} className="animate-spin" /> : null}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ────────────────────────────── Field styles ────────────────────────────── */
export const adminInput =
  "w-full border border-line bg-white px-3 py-2 text-[13px] text-ink outline-none transition-colors placeholder:text-muted/60 focus:border-brown";

export const adminLabel = "mb-1 block text-[10.5px] font-medium uppercase tracking-[0.14em] text-muted";

export function AdminField({
  label,
  error,
  hint,
  children,
  className,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label className={adminLabel}>{label}</label>
      {children}
      {hint && !error ? <p className="mt-1 text-[10.5px] text-muted">{hint}</p> : null}
      {error ? <p className="mt-1 text-[10.5px] text-red-700">{error}</p> : null}
    </div>
  );
}

export function AdminToggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 py-1.5">
      <span className="text-[12px] text-ink-soft">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative h-5 w-9 shrink-0 rounded-full transition-colors",
          checked ? "bg-brown" : "bg-line",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 h-4 w-4 rounded-full bg-white transition-transform",
            checked ? "translate-x-[1.15rem]" : "translate-x-0.5",
          )}
        />
      </button>
    </label>
  );
}
