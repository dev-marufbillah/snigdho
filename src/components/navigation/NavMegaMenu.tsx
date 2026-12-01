"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { NavDropdownCategory, NavDropdownCollection } from "@/types";

type Links = { label: string; url: string }[];

/**
 * The panel that opens under a header item.
 *
 * Three shapes, all driven by Admin → Navigation:
 *  - "shop"        wide, image-led mega menu for Women / Men / Shop (categories + subcategories)
 *  - "collections" the same treatment for curated collections
 *  - "simple"      a tidy two-column list, never a 180px sliver
 */
export function NavMegaMenu({
  kind,
  categories = [],
  collections = [],
  links,
  browseHref,
  browseLabel,
  onNavigate,
}: {
  kind: "shop" | "collections" | "simple";
  categories?: NavDropdownCategory[];
  collections?: NavDropdownCollection[];
  links: Links;
  browseHref: string;
  browseLabel?: string;
  onNavigate: () => void;
}) {
  /* ── Shop / Women / Men: 4 photo tiles + an index of every link ── */
  if (kind === "shop") {
    const tiles = categories.slice(0, 4);
    return (
      <div className="w-[min(58rem,calc(100vw-4rem))] border border-line bg-ivory shadow-[0_24px_60px_-28px_rgba(28,25,23,0.5)]">
        <div className="flex items-center justify-between border-b border-line px-5 py-3">
          <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-muted">Shop by category</p>
          <Link
            href={browseHref}
            onClick={onNavigate}
            className="flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[0.14em] text-brown hover:text-ink"
          >
            {browseLabel ?? "View all"}
            <ArrowRight size={11} strokeWidth={1.6} />
          </Link>
        </div>

        <div className="grid grid-cols-[1fr_1fr_1fr_1fr_15rem] gap-4 p-4">
          {tiles.map((category) => (
            <Link key={category._id} href={`/categories/${category.slug}`} onClick={onNavigate} className="group block">
              <div className="relative aspect-[4/5] overflow-hidden bg-beige">
                {category.image ? (
                  <Image
                    src={category.image}
                    alt={category.name}
                    fill
                    sizes="180px"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.05]"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-ivory-deep">
                    <span className="px-2 text-center font-serif text-sm text-muted">{category.name}</span>
                  </div>
                )}
                <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center bg-ivory/90 text-ink opacity-0 transition-opacity group-hover:opacity-100">
                  <ArrowUpRight size={12} />
                </span>
              </div>
              <p className="mt-2 truncate text-[12px] font-medium text-ink">{category.name}</p>
              <p className="text-[10.5px] text-muted">
                {category.productCount} {category.productCount === 1 ? "piece" : "pieces"}
              </p>
            </Link>
          ))}

          {/* Index — every link on one line each, so nothing wraps into a thin column. */}
          <div className="border-l border-line pl-4">
            <p className="mb-2 text-[9.5px] font-medium uppercase tracking-[0.18em] text-muted">All categories</p>
            <ul className="space-y-1.5">
              {links.slice(0, 12).map((link) => (
                <li key={`${link.label}-${link.url}`}>
                  <Link
                    href={link.url}
                    onClick={onNavigate}
                    className="block truncate text-[12px] text-ink-soft transition-colors hover:text-brown"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {categories.some((category) => category.children?.length) ? (
          <div className="flex flex-wrap gap-x-6 gap-y-1.5 border-t border-line px-5 py-3">
            {categories
              .filter((category) => category.children?.length)
              .flatMap((category) =>
                (category.children ?? []).map((child) => (
                  <Link
                    key={child._id}
                    href={`/categories/${child.slug}`}
                    onClick={onNavigate}
                    className="text-[11px] text-muted transition-colors hover:text-ink"
                  >
                    {category.name} / {child.name}
                  </Link>
                )),
              )}
          </div>
        ) : null}
      </div>
    );
  }

  /* ── Collections: wider tiles, three across ── */
  if (kind === "collections" && collections.length) {
    return (
      <div className="w-[min(40rem,calc(100vw-4rem))] border border-line bg-ivory shadow-[0_24px_60px_-28px_rgba(28,25,23,0.5)]">
        <div className="flex items-center justify-between border-b border-line px-5 py-3">
          <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-muted">Curated collections</p>
          <Link
            href={browseHref}
            onClick={onNavigate}
            className="flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[0.14em] text-brown hover:text-ink"
          >
            View all
            <ArrowRight size={11} strokeWidth={1.6} />
          </Link>
        </div>
        <div className="grid grid-cols-3 gap-3 p-4">
          {collections.slice(0, 3).map((collection) => (
            <Link key={collection._id} href={`/collections/${collection.slug}`} onClick={onNavigate} className="group block">
              <div className="relative aspect-[4/5] overflow-hidden bg-beige">
                {collection.banner ? (
                  <Image
                    src={collection.banner}
                    alt={collection.name}
                    fill
                    sizes="200px"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.05]"
                  />
                ) : null}
              </div>
              <p className="mt-2 truncate text-[12px] font-medium text-ink">{collection.name}</p>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  /* ── Simple: a balanced list, two columns, generous hit areas ── */
  const visible = links.slice(0, 14);
  return (
    <div className="w-[min(30rem,calc(100vw-4rem))] border border-line bg-ivory shadow-[0_18px_50px_-24px_rgba(28,25,23,0.45)]">
      <div className="flex items-center justify-between border-b border-line px-5 py-3">
        <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-muted">Explore</p>
        <Link
          href={browseHref}
          onClick={onNavigate}
          className="flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[0.14em] text-brown hover:text-ink"
        >
          {browseLabel ?? "View all"}
          <ArrowRight size={11} strokeWidth={1.6} />
        </Link>
      </div>
      <ul className={cn("grid gap-x-6 gap-y-1 p-4", visible.length > 5 ? "grid-cols-2" : "grid-cols-1")}>
        {visible.map((child) => (
          <li key={`${child.label}-${child.url}`}>
            <Link
              href={child.url}
              onClick={onNavigate}
              className="flex items-center justify-between border-b border-line/50 py-2 text-[13px] text-ink-soft transition-colors hover:text-ink"
            >
              <span className="truncate">{child.label}</span>
              <ArrowRight size={11} className="opacity-0 transition-opacity hover:opacity-100" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
