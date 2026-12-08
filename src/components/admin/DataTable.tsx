"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export interface Column<T> {
  header: string;
  cell: (row: T) => ReactNode;
  className?: string;
  /** On phones, render this column as a full-width block instead of a label→value line. */
  mobileBlock?: boolean;
}

/**
 * Generic admin data table with debounced search, pagination and a slot for
 * filters. Fetches JSON from the given endpoint ({ ok, data: { items, total… } }).
 */
export function DataTable<T extends { _id: string }>({
  endpoint,
  columns,
  searchPlaceholder = "Search…",
  filters,
  emptyMessage = "Nothing here yet.",
  refreshKey = 0,
  limit = 20,
  extraParams = {},
  onData,
}: {
  endpoint: string;
  columns: Column<T>[];
  searchPlaceholder?: string;
  filters?: ReactNode;
  emptyMessage?: string;
  refreshKey?: number;
  limit?: number;
  /** Additional query params sent with every request (e.g. { stock: "low" }). */
  extraParams?: Record<string, string>;
  /**
   * Everything the endpoint returned besides the page itself — used by the orders table to learn
   * the courier list without a second request.
   */
  onData?: (payload: Record<string, unknown>) => void;
}) {
  const [items, setItems] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query), 350);
    return () => clearTimeout(timer);
  }, [query]);

  const extraKey = JSON.stringify(extraParams);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (debounced) params.set("q", debounced);
      for (const [key, value] of Object.entries(extraParams)) {
        if (value) params.set(key, value);
      }
      const res = await fetch(`${endpoint}?${params.toString()}`, { cache: "no-store" });
      const json = (await res.json()) as {
        ok: boolean;
        data?: { items: T[]; total: number; totalPages: number } & Record<string, unknown>;
        error?: string;
      };
      if (!json.ok || !json.data) throw new Error(json.error ?? "Could not load data.");
      setItems(json.data.items);
      setTotal(json.data.total);
      setTotalPages(json.data.totalPages);
      onData?.(json.data as Record<string, unknown>);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load data.");
      setItems([]);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endpoint, page, debounced, limit, refreshKey, extraKey]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [debounced, extraKey]);

  return (
    <div className="border border-line bg-white/70">
      <div className="flex flex-wrap items-center gap-3 border-b border-line p-3">
        <div className="relative min-w-48 flex-1">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={searchPlaceholder}
            aria-label="Search"
            className="w-full border border-line bg-white py-2 pl-8 pr-3 text-[12.5px] outline-none focus:border-brown"
          />
        </div>
        {filters}
        <span className="text-[11px] text-muted">{total} total</span>
      </div>

      {error ? (
        <p className="px-4 py-10 text-center text-[12.5px] text-red-700">{error}</p>
      ) : loading ? (
        <div className="flex items-center justify-center gap-2 px-4 py-16 text-[12px] text-muted">
          <Loader2 size={14} className="animate-spin" /> Loading…
        </div>
      ) : items.length === 0 ? (
        <p className="px-4 py-16 text-center text-[12.5px] text-muted">{emptyMessage}</p>
      ) : items.length === 0 ? null : (
        <>
        {/* Phones: one stacked card per row — a sideways-scrolling 8-column
            table hides half the data, so each field becomes a label/value line. */}
        <ul className="divide-y divide-line/60 sm:hidden">
          {items.map((row) => {
            const [primary, ...rest] = columns;
            const trailing = rest.filter((column) => column.header === "");
            const blocks = rest.filter((column) => column.header !== "" && column.mobileBlock);
            const fields = rest.filter((column) => column.header !== "" && !column.mobileBlock);
            return (
              <li key={row._id} className="p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">{primary.cell(row)}</div>
                  {trailing.length ? (
                    <div className="shrink-0 text-right text-[10.5px]">{trailing.map((column) => column.cell(row))}</div>
                  ) : null}
                </div>
                {blocks.map((column) => (
                  <div key={column.header} className="mt-2">
                    <p className="text-[9.5px] uppercase tracking-[0.14em] text-muted">{column.header}</p>
                    <div className="mt-0.5 break-words text-left">{column.cell(row)}</div>
                  </div>
                ))}
                {fields.length ? (
                  <dl className="mt-2 space-y-1">
                    {fields.map((column) => (
                      <div key={column.header} className="flex items-baseline justify-between gap-3">
                        <dt className="shrink-0 text-[9.5px] uppercase tracking-[0.14em] text-muted">{column.header}</dt>
                        <dd className="min-w-0 break-words text-right">{column.cell(row)}</dd>
                      </div>
                    ))}
                  </dl>
                ) : null}
              </li>
            );
          })}
        </ul>
        <div className="hidden overflow-x-auto sm:block">
          <table className="w-full min-w-[680px] border-collapse text-left">
            <thead>
              <tr className="border-b border-line bg-[#faf8f4]">
                {columns.map((column) => (
                  <th
                    key={column.header}
                    scope="col"
                    className={cn(
                      "whitespace-nowrap px-3 py-2.5 text-[9.5px] font-medium uppercase tracking-[0.16em] text-muted",
                      column.className,
                    )}
                  >
                    {column.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((row) => (
                <tr key={row._id} className="border-b border-line/60 transition-colors hover:bg-[#faf8f4]">
                  {columns.map((column) => (
                    <td key={column.header} className={cn("px-3 py-3 text-[12.5px] align-middle", column.className)}>
                      {column.cell(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}

      {totalPages > 1 ? (
        <div className="flex items-center justify-between border-t border-line px-3 py-2.5">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="border border-line px-3 py-1.5 text-[10.5px] uppercase tracking-[0.1em] disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-[11px] text-muted">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="border border-line px-3 py-1.5 text-[10.5px] uppercase tracking-[0.1em] disabled:opacity-40"
          >
            Next
          </button>
        </div>
      ) : null}

    </div>
  );
}
