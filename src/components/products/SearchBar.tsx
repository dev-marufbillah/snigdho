"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Search } from "lucide-react";

export function SearchBar({ initialQuery = "" }: { initialQuery?: string }) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const q = query.trim();
        if (q) router.push(`/search?q=${encodeURIComponent(q)}`);
      }}
      className="flex items-center gap-3 border-b border-ink/30 pb-2"
      role="search"
    >
      <Search size={17} className="text-muted" strokeWidth={1.5} />
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search products, SKUs, categories…"
        aria-label="Search products"
        className="w-full bg-transparent text-sm outline-none placeholder:text-muted/70"
      />
      <button type="submit" className="text-[11px] font-medium uppercase tracking-[0.18em] text-brown">
        Search
      </button>
    </form>
  );
}
