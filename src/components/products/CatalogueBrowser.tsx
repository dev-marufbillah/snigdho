"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ProductFilters } from "@/components/products/ProductFilters";
import { ProductCard } from "@/components/products/ProductCard";
import { Pagination } from "@/components/products/Pagination";
import { EmptyState, Spinner } from "@/components/ui";
import { cn, formatBDT } from "@/lib/utils";
import type { ProductCardData } from "@/types";
import type { FilterFacets } from "@/components/products/ProductFilters";

/**
 * The shop / category listing, driven from the browser.
 *
 * Why this exists: ticking a filter used to push a new URL and let the whole route render again.
 * Every server component remounted, the route-level `loading.tsx` painted its "Preparing your page"
 * skeleton, and — with `scroll: false` being lost whenever a `<Link>` or the proxy re-rendered the
 * tree — the page jumped back to the top. Choosing three sizes meant being thrown to the top three
 * times.
 *
 * Now the first page of results is still rendered on the server (fast first paint, SEO), and every
 * later change is a `fetch` of `/api/products` that swaps only the grid. Nothing remounts, no
 * skeleton flashes, and the scroll position is captured and restored around the swap so the visitor
 * stays exactly where they were — on desktop mid-sidebar, on the phone inside the filter sheet or
 * next to an empty mobile toolbar.
 *
 * Layout is identical to the server version: toolbar + sticky sidebar + grid + pagination.
 */

const PAGE_SIZE = 12;

export interface CatalogueBrowserProps {
  facets: FilterFacets;
  /** First page, rendered on the server. */
  initialProducts: ProductCardData[];
  initialTotal: number;
  initialPage: number;
  initialTotalPages: number;
  basePath: string;
  /** `query` strings that are not filters (a category page pins its own category). */
  pinned?: Record<string, string | null>;
  /** Icon row under the sidebar (categories page shows "In <category>" chips above instead). */
  priceFootnote?: string;
  emptyTitle: string;
  emptyDescription: string;
}

/** The API wraps payloads as `{ ok, data }`; accept both shapes so the client never guesses. */
function unwrap(payload: unknown): Partial<Feed> {
  if (payload && typeof payload === "object" && "data" in payload) {
    return ((payload as { data?: Partial<Feed> }).data ?? {}) as Partial<Feed>;
  }
  return (payload ?? {}) as Partial<Feed>;
}

type Feed = {
  products: ProductCardData[];
  total: number;
  page: number;
  totalPages: number;
};

function feedUrl(basePath: string, hash: string, pinned: Record<string, string | null> | undefined, page: number) {
  const params = new URLSearchParams(hash);
  for (const [key, value] of Object.entries(pinned ?? {})) {
    if (value) params.set(key, value);
    else params.delete(key);
  }
  params.set("page", String(page));
  params.set("limit", String(PAGE_SIZE));
  return `/api/products?${params.toString()}`;
}

export function CatalogueBrowser({
  facets,
  initialProducts,
  initialTotal,
  initialPage,
  initialTotalPages,
  basePath,
  pinned,
  priceFootnote,
  emptyTitle,
  emptyDescription,
}: CatalogueBrowserProps) {
  const pathname = usePathname();
  /*
   * The filter state lives here, not in the router.
   *
   * Every `router.push` — even with `scroll: false` — made Next re-render this route on the server,
   * which flashed the route skeleton, threw the page to the top and dropped the visitor mid-sidebar.
   * So the browser owns the state: `history.replaceState` keeps `?sizes=M&colors=Brown` in the
   * address bar (shareable, and still what a reload renders), and only the grid is fetched.
   */
  const [hash, setHash] = useState(() => (typeof window === "undefined" ? "" : window.location.search.replace(/^\?/, "")));

  const gridRef = useRef<HTMLDivElement | null>(null);
  /* Set when a page button was pressed: after the new page lands, put the grid top in view. */
  const pageJump = useRef(false);

  const [feed, setFeed] = useState<Feed>({
    products: initialProducts,
    total: initialTotal,
    page: initialPage,
    totalPages: initialTotalPages,
  });
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  /* What the visitor is looking at: the hash we loaded, and the one we asked for. */
  const loadedHash = useRef(hash);
  const inFlight = useRef<string | null>(null);

  /* Scroll position is captured before the request and put back after the swap. */
  const scrollY = useRef(0);
  const scrollTimer = useRef<number | null>(null);

  /* Keep the address bar in step with the filters (also for back/forward). */
  useEffect(() => {
    const next = hash ? `${pathname}?${hash}` : pathname;
    if (`${window.location.pathname}${window.location.search}` !== next) {
      window.history.replaceState(null, "", next);
    }
  }, [hash, pathname]);

  useEffect(() => {
    const onPop = () => setHash(window.location.search.replace(/^\?/, ""));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    if (hash === loadedHash.current) return;
    if (inFlight.current === hash) return;

    const controller = new AbortController();
    inFlight.current = hash;
    setLoading(true);
    setFailed(false);
    scrollY.current = window.scrollY;

    fetch(feedUrl(basePath, hash, pinned, 1), { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(String(response.status));
        return response.json() as Promise<unknown>;
      })
      .then((payload) => {
        if (controller.signal.aborted) return;
        const data = unwrap(payload);
        loadedHash.current = hash;
        setFeed({
          products: data.products ?? [],
          total: data.total ?? 0,
          page: data.page ?? 1,
          totalPages: data.totalPages ?? 1,
        });
        setLoading(false);
        /* Put the page back where it was — the grid above may have changed height. */
        if (scrollTimer.current) window.clearTimeout(scrollTimer.current);
        scrollTimer.current = window.setTimeout(() => window.scrollTo({ top: scrollY.current, behavior: "instant" as ScrollBehavior }), 0);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setLoading(false);
        setFailed(true);
        void error;
      })
      .finally(() => {
        if (inFlight.current === hash) inFlight.current = null;
      });

    return () => controller.abort();
  }, [hash, basePath, pinned]);

  /* Paging: same deal — fetch the page, swap the grid, keep the scroll where it is. */
  const goToPage = useCallback(
    (page: number) => {
      const params = new URLSearchParams(hash);
      for (const [key, value] of Object.entries(pinned ?? {})) {
        if (value) params.set(key, value);
        else params.delete(key);
      }
      if (page > 1) params.set("page", String(page));
      else params.delete("page");

      pageJump.current = true;
      setLoading(true);

      fetch(feedUrl(basePath, hash, pinned, page))
        .then((response) => (response.ok ? (response.json() as Promise<unknown>) : Promise.reject(new Error("feed"))))
        .then((payload) => {
          const data = unwrap(payload);
          setFeed({
            products: data.products ?? [],
            total: data.total ?? 0,
            page: data.page ?? page,
            totalPages: data.totalPages ?? 1,
          });
          setLoading(false);
          /* Keep the filter state, change only the page (this also re-runs the grid effect). */
          const nextHash = new URLSearchParams(hash);
          if (page > 1) nextHash.set("page", String(page));
          else nextHash.delete("page");
          loadedHash.current = nextHash.toString();
          setHash(nextHash.toString());
        })
        .catch(() => setLoading(false));
    },
    [basePath, hash, pinned],
  );

  /* After a page change the new results start at the top of the grid — not at the bottom where the
     pager happens to sit, and never at the top of the whole page. */
  useLayoutEffect(() => {
    if (!pageJump.current || !gridRef.current) return;
    pageJump.current = false;
    const top = gridRef.current.getBoundingClientRect().top + window.scrollY - 96;
    window.scrollTo({ top: Math.max(0, top), behavior: "instant" as ScrollBehavior });
  }, [feed.page, feed.products]);

  const busy = loading;

  return (
    <>
      <ProductFilters facets={facets} total={feed.total} search={hash} onSearchChange={setHash} />

      <div className="lg:pl-72">
        <div className={cn("relative transition-opacity duration-300", busy ? "pointer-events-none opacity-50" : "opacity-100")}>
          {/* Small "updating" pill next to the grid, so the change is noticed without a jump. */}
          {busy ? (
            <div className="pointer-events-none absolute -top-9 right-0 z-10 flex items-center gap-1.5 bg-ivory/90 px-2.5 py-1 text-[10.5px] uppercase tracking-[0.16em] text-brown">
              <Spinner className="h-3 w-3" /> updating
            </div>
          ) : null}

          {feed.products.length ? (
            <div ref={gridRef} className="catalogue-collapse grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
              {feed.products.map((product, index) => (
                <ProductCard key={product._id} product={product} priority={index < 4} />
              ))}
            </div>
          ) : (
            <EmptyState title={emptyTitle} description={emptyDescription} />
          )}
        </div>

        {failed ? (
          <p className="mt-6 text-[12px] text-brown">
            Could not refresh the results —{" "}
            <button type="button" className="underline" onClick={() => window.location.reload()}>
              reload the page
            </button>
            .
          </p>
        ) : null}

        {feed.totalPages > 1 ? (
          <Pagination
            page={feed.page}
            totalPages={feed.totalPages}
            onNavigate={goToPage}
            onPrefetch={(page) => {
              void fetch(feedUrl(basePath, hash, pinned, page), { priority: "low" as RequestPriority }).catch(() => {});
            }}
          />
        ) : null}

        {priceFootnote ? (
          <p className="mt-10 text-center text-[11px] uppercase tracking-[0.16em] text-muted">{priceFootnote}</p>
        ) : null}
      </div>
    </>
  );
}

export function cataloguePriceFootnote(min: number) {
  return `Prices from ${formatBDT(min)}`;
}
