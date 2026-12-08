import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Pagination that preserves the current query string.
 *
 * Two modes: plain links (server pages, works without JS) and — when `onNavigate` is given — real
 * buttons that let the client shell swap only the grid, so paging never reloads the route.
 */
export function Pagination({
  page,
  totalPages,
  basePath,
  searchParams,
  onNavigate,
  onPrefetch,
}: {
  page: number;
  totalPages: number;
  basePath?: string;
  searchParams?: Record<string, string | string[] | undefined>;
  onNavigate?: (page: number) => void;
  onPrefetch?: (page: number) => void;
}) {
  if (totalPages <= 1) return null;

  const href = (target: number) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(searchParams ?? {})) {
      if (key === "page" || value === undefined) continue;
      params.set(key, Array.isArray(value) ? value.join(",") : value);
    }
    if (target > 1) params.set("page", String(target));
    const query = params.toString();
    if (!basePath) return query ? `?${query}` : "";
    return query ? `${basePath}?${query}` : basePath;
  };

  /* One place decides link vs button, so both paths stay in sync. */
  const Item = ({
    target,
    label,
    current,
    className,
    children,
  }: {
    target: number;
    label?: string;
    current?: boolean;
    className: string;
    children: React.ReactNode;
  }) => {
    if (onNavigate) {
      return (
        <button
          type="button"
          onClick={() => onNavigate(target)}
          onMouseEnter={() => onPrefetch?.(target)}
          aria-label={label}
          aria-current={current ? "page" : undefined}
          className={className}
        >
          {children}
        </button>
      );
    }
    return (
      <Link href={href(target)} aria-label={label} aria-current={current ? "page" : undefined} className={className}>
        {children}
      </Link>
    );
  };

  const pages: (number | "…")[] = [];
  const window = 1;
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || Math.abs(i - page) <= window) pages.push(i);
    else if (pages[pages.length - 1] !== "…") pages.push("…");
  }

  return (
    <nav aria-label="Pagination" className="mt-14 flex items-center justify-center gap-1.5">
      {page > 1 ? (
        <Item
          target={page - 1}
          label="Previous page"
          className="flex h-9 w-9 items-center justify-center border border-line text-ink-soft transition-colors hover:border-ink"
        >
          <ChevronLeft size={15} />
        </Item>
      ) : null}

      {pages.map((entry, i) =>
        entry === "…" ? (
          <span key={`gap-${i}`} className="px-1.5 text-xs text-muted">
            …
          </span>
        ) : (
          <Item
            key={entry}
            target={entry}
            current={entry === page}
            className={cn(
              "flex h-9 min-w-9 items-center justify-center border px-2 text-xs transition-colors",
              entry === page
                ? "border-ink bg-ink text-ivory"
                : "border-line text-ink-soft hover:border-ink",
            )}
          >
            {entry}
          </Item>
        ),
      )}

      {page < totalPages ? (
        <Item
          target={page + 1}
          label="Next page"
          className="flex h-9 w-9 items-center justify-center border border-line text-ink-soft transition-colors hover:border-ink"
        >
          <ChevronRight size={15} />
        </Item>
      ) : null}
    </nav>
  );
}
