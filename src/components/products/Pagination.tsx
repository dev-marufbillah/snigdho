import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** Server-rendered pagination that preserves the current query string. */
export function Pagination({
  page,
  totalPages,
  basePath,
  searchParams,
}: {
  page: number;
  totalPages: number;
  basePath: string;
  searchParams: Record<string, string | string[] | undefined>;
}) {
  if (totalPages <= 1) return null;

  const href = (target: number) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(searchParams)) {
      if (key === "page" || value === undefined) continue;
      params.set(key, Array.isArray(value) ? value.join(",") : value);
    }
    if (target > 1) params.set("page", String(target));
    const query = params.toString();
    return query ? `${basePath}?${query}` : basePath;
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
        <Link
          href={href(page - 1)}
          aria-label="Previous page"
          className="flex h-9 w-9 items-center justify-center border border-line text-ink-soft transition-colors hover:border-ink"
        >
          <ChevronLeft size={15} />
        </Link>
      ) : null}

      {pages.map((entry, i) =>
        entry === "…" ? (
          <span key={`gap-${i}`} className="px-1.5 text-xs text-muted">
            …
          </span>
        ) : (
          <Link
            key={entry}
            href={href(entry)}
            aria-current={entry === page ? "page" : undefined}
            className={cn(
              "flex h-9 min-w-9 items-center justify-center border px-2 text-xs transition-colors",
              entry === page
                ? "border-ink bg-ink text-ivory"
                : "border-line text-ink-soft hover:border-ink",
            )}
          >
            {entry}
          </Link>
        ),
      )}

      {page < totalPages ? (
        <Link
          href={href(page + 1)}
          aria-label="Next page"
          className="flex h-9 w-9 items-center justify-center border border-line text-ink-soft transition-colors hover:border-ink"
        >
          <ChevronRight size={15} />
        </Link>
      ) : null}
    </nav>
  );
}
