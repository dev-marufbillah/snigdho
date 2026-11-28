"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Clock, Loader2, Search, Sparkles, TrendingUp, X } from "lucide-react";
import { formatBDT, cn } from "@/lib/utils";
import type { NavDropdownCategory } from "@/types";

interface Suggestion {
  type: "category" | "collection";
  label: string;
  href: string;
  image?: string;
  meta?: string;
}

interface ProductHit {
  _id: string;
  name: string;
  slug: string;
  price: number;
  image: string | null;
}

const POPULAR = ["Coats", "Sweaters", "Cardigans", "Scarves", "Jackets"];
const RECENT_KEY = "snigdho:recent-searches";

function readRecent(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string").slice(0, 5) : [];
  } catch {
    return [];
  }
}

function pushRecent(term: string) {
  if (typeof window === "undefined") return;
  try {
    const next = [term, ...readRecent().filter((t) => t.toLowerCase() !== term.toLowerCase())].slice(0, 5);
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    /* storage disabled — search still works */
  }
}

/**
 * The one search surface, used by the header (a centred command palette) and by the
 * search results page. It searches categories, collections and products as you type,
 * remembers recent searches, and never leaves the customer on a dead end.
 */
export function SearchPalette({
  categories = [],
  collections = [],
  initialQuery = "",
  variant = "panel",
  autoFocus = false,
  onClose,
}: {
  categories?: NavDropdownCategory[];
  collections?: { _id: string; name: string; slug: string; banner?: string }[];
  initialQuery?: string;
  variant?: "panel" | "inline";
  autoFocus?: boolean;
  onClose?: () => void;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState(initialQuery);
  const [products, setProducts] = useState<ProductHit[]>([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(-1);
  const [recent, setRecent] = useState<string[]>([]);

  useEffect(() => {
    setRecent(readRecent());
  }, []);

  useEffect(() => {
    if (autoFocus) setTimeout(() => inputRef.current?.focus(), 80);
  }, [autoFocus]);

  // Suggestions come from data we already have — instant, no request needed.
  const textSuggestions = useMemo<Suggestion[]>(() => {
    const term = query.trim().toLowerCase();
    if (!term) return [];
    const cats: Suggestion[] = categories
      .filter((c) => c.name.toLowerCase().includes(term))
      .slice(0, 3)
      .map((c) => ({
        type: "category",
        label: c.name,
        href: `/categories/${c.slug}`,
        image: c.image,
        meta: `${c.productCount} ${c.productCount === 1 ? "piece" : "pieces"}`,
      }));
    const cols: Suggestion[] = collections
      .filter((c) => c.name.toLowerCase().includes(term))
      .slice(0, 2)
      .map((c) => ({
        type: "collection",
        label: c.name,
        href: `/collections/${c.slug}`,
        image: c.banner,
        meta: "Collection",
      }));
    return [...cats, ...cols];
  }, [query, categories, collections]);

  // Product hits are debounced and abortable.
  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) {
      setProducts([]);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(term)}&limit=6`, {
          signal: controller.signal,
        });
        const json = (await res.json()) as { data?: { products?: ProductHit[] } };
        setProducts(json.data?.products ?? []);
      } catch {
        /* aborted or offline — leave previous results */
      } finally {
        setLoading(false);
      }
    }, 240);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => setActive(-1), [query]);

  const go = (href: string) => {
    if (query.trim()) pushRecent(query.trim());
    onClose?.();
    router.push(href);
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const term = query.trim();
    if (!term) return;
    go(`/search?q=${encodeURIComponent(term)}`);
  };

  const searchAllHref = `/search?q=${encodeURIComponent(query.trim())}`;

  /**
   * On the results page the palette sits above the results themselves, so it only
   * expands while the customer is typing something *new* — otherwise the same hits
   * would be listed twice.
   */
  const showPanel =
    variant === "panel" ||
    (query.trim().length > 0 && query.trim().toLowerCase() !== initialQuery.trim().toLowerCase());
  const rows = textSuggestions.length + products.length + (query.trim() ? 1 : 0);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((i) => (i + 1) % Math.max(rows, 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((i) => (i - 1 + rows) % Math.max(rows, 1));
    } else if (event.key === "Escape") {
      onClose?.();
    } else if (event.key === "Enter" && active >= 0) {
      event.preventDefault();
      const target =
        active < textSuggestions.length
          ? textSuggestions[active]!.href
          : active < textSuggestions.length + products.length
            ? `/product/${products[active - textSuggestions.length]!.slug}`
            : searchAllHref;
      go(target);
    }
  };

  return (
    <div className={cn("w-full", variant === "inline" && "mx-auto max-w-2xl")}>
      <form
        onSubmit={submit}
        className={cn(
          "flex items-center gap-2.5 border border-line bg-ivory px-3.5 transition-colors focus-within:border-ink/40 sm:gap-3 sm:px-4",
          variant === "inline" ? "h-14" : "h-14 shadow-[0_20px_50px_-30px_rgba(28,25,23,0.55)]",
        )}
        role="search"
      >
        <Search size={18} strokeWidth={1.5} className="shrink-0 text-muted" />
        <input
          ref={inputRef}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Search coats, sweaters…"
          aria-label="Search"
          autoComplete="off"
          enterKeyHint="search"
          className="w-full min-w-0 bg-transparent text-[16px] outline-none placeholder:text-[12.5px] placeholder:text-muted/80 sm:text-[14px] sm:placeholder:text-[13.5px]"
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Clear search"
            className="shrink-0 text-muted transition-colors hover:text-ink"
          >
            <X size={15} strokeWidth={1.6} />
          </button>
        ) : null}
        {loading ? <Loader2 size={15} className="shrink-0 animate-spin text-muted" /> : null}
        <button
          type="submit"
          aria-label="Search"
          className="shrink-0 text-[10.5px] font-medium uppercase tracking-[0.18em] text-brown transition-colors hover:text-ink"
        >
          <ArrowRight size={15} strokeWidth={1.6} className="sm:hidden" />
          <span className="hidden sm:inline">Search</span>
        </button>
      </form>

      {/* Results / discovery */}
      {!showPanel ? null : query.trim() ? (
        <div className="mt-1 max-h-[64vh] overflow-y-auto overscroll-contain border border-line bg-ivory">
          {textSuggestions.length ? (
            <ul className="p-1.5">
              {textSuggestions.map((suggestion, i) => (
                <li key={`${suggestion.type}-${suggestion.href}`}>
                  <Link
                    href={suggestion.href}
                    onClick={() => go(suggestion.href)}
                    className={cn(
                      "flex items-center gap-3 px-2.5 py-2 transition-colors",
                      active === i ? "bg-beige/70" : "hover:bg-beige/50",
                    )}
                  >
                    <span className="relative h-10 w-10 shrink-0 overflow-hidden bg-beige">
                      {suggestion.image ? (
                        <Image src={suggestion.image} alt="" fill sizes="40px" className="object-cover" />
                      ) : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] text-ink">{suggestion.label}</span>
                      <span className="block text-[9.5px] uppercase tracking-[0.14em] text-muted">
                        {suggestion.meta}
                      </span>
                    </span>
                    <ArrowRight size={13} className="shrink-0 text-muted" strokeWidth={1.6} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}

          {products.length ? (
            <div className="border-t border-line/70 p-1.5">
              <p className="px-2.5 py-1.5 text-[9.5px] uppercase tracking-[0.2em] text-muted">Products</p>
              <ul>
                {products.map((product, i) => {
                  const rowIndex = textSuggestions.length + i;
                  return (
                    <li key={product._id}>
                      <Link
                        href={`/product/${product.slug}`}
                        onClick={() => go(`/product/${product.slug}`)}
                        className={cn(
                          "flex items-center gap-3 px-2.5 py-2 transition-colors",
                          active === rowIndex ? "bg-beige/70" : "hover:bg-beige/50",
                        )}
                      >
                        <span className="relative h-10 w-10 shrink-0 overflow-hidden bg-beige">
                          {product.image ? (
                            <Image src={product.image} alt="" fill sizes="40px" className="object-cover" />
                          ) : null}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-[13px] text-ink">{product.name}</span>
                        <span className="shrink-0 text-[12px] text-ink-soft">{formatBDT(product.price)}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}

          {!loading && !textSuggestions.length && !products.length ? (
            <p className="px-4 py-6 text-center text-[12.5px] text-muted">
              Nothing matched “{query.trim()}”. Try a simpler word.
            </p>
          ) : null}

          <button
            type="button"
            onClick={() => go(searchAllHref)}
            className={cn(
              "flex w-full items-center justify-between border-t border-line px-4 py-3 text-[11px] font-medium uppercase tracking-[0.16em] text-brown transition-colors",
              active === rows - 1 ? "bg-beige/70" : "hover:bg-beige/50",
            )}
          >
            See all results for “{query.trim()}”
            <ArrowRight size={13} strokeWidth={1.6} />
          </button>
        </div>
      ) : (
        <div className="mt-1 max-h-[64vh] overflow-y-auto overscroll-contain border border-line bg-ivory p-3 sm:p-4">
          {recent.length ? (
            <div className="mb-4">
              <p className="flex items-center gap-1.5 text-[9.5px] uppercase tracking-[0.2em] text-muted">
                <Clock size={11} strokeWidth={1.6} /> Recent
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {recent.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => go(`/search?q=${encodeURIComponent(term)}`)}
                    className="border border-line px-2.5 py-1 text-[11.5px] text-ink-soft transition-colors hover:border-ink hover:text-ink"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <p className="flex items-center gap-1.5 text-[9.5px] uppercase tracking-[0.2em] text-muted">
            <TrendingUp size={11} strokeWidth={1.6} /> Popular
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {POPULAR.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => go(`/search?q=${encodeURIComponent(term)}`)}
                className="border border-line px-2.5 py-1 text-[11.5px] text-ink-soft transition-colors hover:border-ink hover:text-ink"
              >
                {term}
              </button>
            ))}
          </div>

          {categories.length ? (
            <>
              <p className="mt-4 flex items-center gap-1.5 text-[9.5px] uppercase tracking-[0.2em] text-muted">
                <Sparkles size={11} strokeWidth={1.6} /> Browse categories
              </p>
              <div className="mt-2 grid grid-cols-4 gap-1.5 sm:gap-2">
                {categories.slice(0, 4).map((category) => (
                  <Link key={category._id} href={`/categories/${category.slug}`} onClick={() => onClose?.()} className="group block">
                    <span className="relative block aspect-[4/5] overflow-hidden bg-beige">
                      {category.image ? (
                        <Image
                          src={category.image}
                          alt=""
                          fill
                          sizes="120px"
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : null}
                    </span>
                    <span className="mt-1.5 block truncate text-[11.5px] text-ink">{category.name}</span>
                  </Link>
                ))}
              </div>
            </>
          ) : null}
        </div>
      )}
    </div>
  );
}
