"use client";

import { useEffect, useRef, useState } from "react";
import { SlidersHorizontal, X, ChevronDown } from "lucide-react";
import { formatBDT, cn } from "@/lib/utils";
import { Spinner } from "@/components/ui";

export interface FilterFacets {
  categories: { slug: string; name: string; count?: number }[];
  sizes: string[];
  colors: { name: string; hex: string }[];
  priceRange: { min: number; max: number };
}

const SORTS = [
  { value: "latest", label: "Newest" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "popularity", label: "Popularity" },
  { value: "best_selling", label: "Best Selling" },
];

export function ProductFilters({
  facets,
  total,
  search = "",
  onSearchChange,
}: {
  facets: FilterFacets;
  total: number;
  /** Current filter query string, owned by CatalogueBrowser. */
  search: string;
  onSearchChange: (next: string) => void;
}) {
  const params = new URLSearchParams(search);
  const pending = false;
  const [mobileOpen, setMobileOpen] = useState(false);
  /* Captured in the click that opens the sheet: by the time an effect runs, the jump may have happened. */
  const sheetY = useRef(0);

  const openSheet = () => {
    sheetY.current = window.scrollY;
    setMobileOpen(true);
  };

  /*
   * While the sheet is open the page behind it must not scroll (iOS especially).
   *
   * Pinning the body with `overflow: hidden` is not enough on its own: React inserts a style block
   * for this rule *above* the page, and a layout style insert scrolls the document to the top. So
   * the current position is captured first and put back immediately, and the document is also
   * pinned in place with `position: fixed` so no reflow can move it.
   */
  useEffect(() => {
    if (!mobileOpen) return;
    const y = sheetY.current;
    const body = document.body;
    const previous = { overflow: body.style.overflow, position: body.style.position, top: body.style.top, width: body.style.width };
    body.style.position = "fixed";
    body.style.top = `-${y}px`;
    body.style.width = "100%";
    body.style.overflow = "hidden";
    if (Math.abs(window.scrollY - y) > 1) window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior });
    return () => {
      body.style.overflow = previous.overflow;
      body.style.position = previous.position;
      body.style.top = previous.top;
      body.style.width = previous.width;
      window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior });
    };
  }, [mobileOpen]);

  const current = (key: string) => params.get(key) ?? "";
  const currentList = (key: string) =>
    params.get(key) ? params.get(key)!.split(",").filter((v: string) => Boolean(v)) : [];

  const update = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(search);
    for (const [key, value] of Object.entries(updates)) {
      if (!value) next.delete(key);
      else next.set(key, value);
    }
    next.delete("page");
    onSearchChange(next.toString());
  };

  /* On the phone the sheet closes the moment something is picked — the results are already on
     their way, and the visitor lands back exactly where the sheet was opened. */
  const afterPick = () => {
    if (window.matchMedia("(max-width: 1023px)").matches) setMobileOpen(false);
  };

  const updateAndClose = (updates: Record<string, string | null>) => {
    update(updates);
    afterPick();
  };

  const toggleList = (key: string, value: string) => {
    const list = currentList(key);
    const next = list.includes(value) ? list.filter((v: string) => v !== value) : [...list, value];
    updateAndClose({ [key]: next.length ? next.join(",") : null });
  };

  const activeCount =
    currentList("sizes").length +
    currentList("colors").length +
    (current("minPrice") ? 1 : 0) +
    (current("maxPrice") ? 1 : 0) +
    (current("inStock") ? 1 : 0) +
    (current("onSale") ? 1 : 0);

  const body = (
    <div className="space-y-7">
      {/* Category */}
      <fieldset>
        <legend className="mb-3 text-[11px] font-medium uppercase tracking-[0.18em] text-ink">Category</legend>
        <div className="space-y-2">
          {facets.categories.map((cat) => {
            const active = current("category") === cat.slug;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => updateAndClose({ category: active ? null : cat.slug })}
                className={cn(
                  "flex w-full items-center justify-between text-left text-[13px] transition-colors",
                  active ? "text-brown" : "text-ink-soft hover:text-ink",
                )}
              >
                <span className="flex items-center gap-2">
                  <span
                    className={cn(
                      "flex h-3.5 w-3.5 items-center justify-center border transition-colors",
                      active ? "border-brown bg-brown" : "border-line",
                    )}
                  >
                    {active ? <span className="h-1.5 w-1.5 bg-ivory" /> : null}
                  </span>
                  {cat.name}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Price */}
      <fieldset>
        <legend className="mb-3 text-[11px] font-medium uppercase tracking-[0.18em] text-ink">Price</legend>
        <div className="flex items-center gap-2">
          <input
            type="number"
            inputMode="numeric"
            placeholder={String(facets.priceRange.min)}
            defaultValue={current("minPrice")}
            onBlur={(e) => updateAndClose({ minPrice: e.target.value || null })}
            aria-label="Minimum price"
            className="w-full border border-line bg-white/70 px-2.5 py-2 text-xs outline-none focus:border-brown"
          />
          <span className="text-muted">–</span>
          <input
            type="number"
            inputMode="numeric"
            placeholder={String(facets.priceRange.max)}
            defaultValue={current("maxPrice")}
            onBlur={(e) => updateAndClose({ maxPrice: e.target.value || null })}
            aria-label="Maximum price"
            className="w-full border border-line bg-white/70 px-2.5 py-2 text-xs outline-none focus:border-brown"
          />
        </div>
        <p className="mt-2 text-[11px] text-muted">
          Range {formatBDT(facets.priceRange.min)} – {formatBDT(facets.priceRange.max)}
        </p>
      </fieldset>

      {/* Sizes */}
      {facets.sizes.length ? (
        <fieldset>
          <legend className="mb-3 text-[11px] font-medium uppercase tracking-[0.18em] text-ink">Size</legend>
          <div className="flex flex-wrap gap-2">
            {facets.sizes.map((size) => {
              const active = currentList("sizes").includes(size);
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => toggleList("sizes", size)}
                  aria-pressed={active}
                  className={cn(
                    "min-w-10 border px-2.5 py-1.5 text-[11.5px] transition-colors",
                    active ? "border-ink bg-ink text-ivory" : "border-line text-ink-soft hover:border-ink",
                  )}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </fieldset>
      ) : null}

      {/* Colors */}
      {facets.colors.length ? (
        <fieldset>
          <legend className="mb-3 text-[11px] font-medium uppercase tracking-[0.18em] text-ink">Colour</legend>
          <div className="flex flex-wrap gap-2.5">
            {facets.colors.map((color) => {
              const active = currentList("colors").includes(color.name);
              return (
                <button
                  key={color.name}
                  type="button"
                  onClick={() => toggleList("colors", color.name)}
                  title={color.name}
                  aria-label={color.name}
                  aria-pressed={active}
                  className={cn(
                    "h-6 w-6 rounded-full border transition-all",
                    active ? "border-ink ring-1 ring-ink ring-offset-2 ring-offset-ivory" : "border-line",
                  )}
                  style={{ background: color.hex }}
                />
              );
            })}
          </div>
        </fieldset>
      ) : null}

      {/* Availability */}
      <fieldset>
        <legend className="mb-3 text-[11px] font-medium uppercase tracking-[0.18em] text-ink">Availability</legend>
        <div className="space-y-2">
          {[
            { key: "inStock", label: "In stock only" },
            { key: "onSale", label: "On sale" },
          ].map((option) => {
            const active = Boolean(current(option.key));
            return (
              <label key={option.key} className="flex cursor-pointer items-center gap-2 text-[13px] text-ink-soft">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => updateAndClose({ [option.key]: e.target.checked ? "1" : null })}
                  className="h-3.5 w-3.5 accent-[#5b4030]"
                />
                {option.label}
              </label>
            );
          })}
        </div>
      </fieldset>

      {activeCount > 0 ? (
        <button
          type="button"
          onClick={() =>
            update({ sizes: null, colors: null, minPrice: null, maxPrice: null, inStock: null, onSale: null })
          }
          className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-brown"
        >
          <X size={12} /> Clear filters ({activeCount})
        </button>
      ) : null}
    </div>
  );

  return (
    <>
      {/* Toolbar */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <p className="text-[12.5px] text-muted">
          {total} {total === 1 ? "product" : "products"}
          {pending ? <span className="ml-2 inline-flex items-center gap-1.5 text-brown"><Spinner className="h-3 w-3" /> updating</span> : null}
        </p>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={openSheet}
            className="flex items-center gap-2 border border-line px-3 py-2 text-[11px] uppercase tracking-[0.14em] lg:hidden"
          >
            <SlidersHorizontal size={13} /> Filters{activeCount ? ` (${activeCount})` : ""}
          </button>
          <div className="relative">
            <select
              value={current("sort") || "latest"}
              onChange={(e) => update({ sort: e.target.value === "latest" ? null : e.target.value })}
              aria-label="Sort products"
              className="appearance-none border border-line bg-transparent py-2 pl-3 pr-8 text-[11px] uppercase tracking-[0.14em] outline-none focus:border-brown"
            >
              {SORTS.map((sort) => (
                <option key={sort.value} value={sort.value}>
                  {sort.label}
                </option>
              ))}
            </select>
            <ChevronDown size={13} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-muted" />
          </div>
        </div>
      </div>

      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 lg:block" aria-label="Product filters">
        {body}
      </aside>

      {/* Mobile sheet */}
      <div
        className={cn("fixed inset-0 z-[65] lg:hidden", mobileOpen ? "pointer-events-auto" : "pointer-events-none")}
        aria-hidden={!mobileOpen}
      >
        <div
          className={cn("absolute inset-0 bg-ink/40 transition-opacity", mobileOpen ? "opacity-100" : "opacity-0")}
          onClick={() => setMobileOpen(false)}
        />
        {/*
          The panel is the scroll container, so the header and the button stay put and only the
          filter list moves. `overflow-hidden` on the panel keeps round corners over the scroller;
          `overscroll-contain` stops the page behind from scrolling when the list ends.
        */}
        <div
          className={cn(
            "absolute bottom-0 left-0 right-0 flex max-h-[85vh] flex-col overflow-hidden rounded-t-xl bg-ivory transition-transform duration-400",
            mobileOpen ? "translate-y-0" : "translate-y-full",
          )}
          role="dialog"
          aria-label="Filters"
        >
          <div className="flex shrink-0 items-center justify-between px-6 pb-3 pt-5">
            <h2 className="font-serif text-lg">Filters</h2>
            <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close filters">
              <X size={19} />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6">
            {body}
          </div>
          <div className="shrink-0 border-t border-line bg-ivory px-6 pb-4 pt-3">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="w-full rounded-full bg-brown-dark py-3 text-sm text-ivory"
            >
              {pending ? "Updating…" : `Show ${total} products`}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
