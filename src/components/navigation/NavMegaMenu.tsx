"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { NavCategoryNode, NavDropdownCategory, NavDropdownCollection } from "@/types";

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
  /**
   * The path of categories being drilled into. Every panel used to share one piece of
   * module state, so hovering a category in the Women's panel silently changed the Shop
   * panel underneath it. Showing a whole path fixes that and gives the breadcrumb.
   */
  const [path, setPath] = useState<NavCategoryNode[]>([]);
  const hovered = path.at(-1) ?? null;
  // A reopened menu should start from the tiles again, not from the last shop it showed.
  const [wasOpen, setWasOpen] = useState(false);
  useEffect(() => {
    const open = kind === "shop";
    if (open && !wasOpen) setPath([]);
    setWasOpen(open);
  }, [kind, wasOpen]);

  /* ── Shop / Women / Men: photo tiles, then every level of the tree ── */
  if (kind === "shop") {
    return (
      <div className="w-[min(64rem,calc(100vw-4rem))] border border-line bg-ivory shadow-[0_24px_60px_-28px_rgba(28,25,23,0.5)]">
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

        <div className="grid gap-5 p-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.55fr)]">
          {/*
            Level 1 — the shop's own categories. Clicking one swaps the tab in the
            right-hand column, so a category can lead to a menu instead of a dead end.
          */}
          <div>
            <p className="mb-2 flex items-center justify-between text-[9.5px] font-medium uppercase tracking-[0.18em] text-muted">
              <span>Categories</span>
              <span>{categories.length}</span>
            </p>
            <ul className="-mx-1.5 max-h-[24rem] overflow-y-auto pr-1">
              {categories.map((category) => {
                const active = category._id === hovered?._id;
                return (
                  <li key={category._id}>
                    <button
                      type="button"
                      onMouseEnter={() => setPath([category])}
                      onFocus={() => setPath([category])}
                      onClick={() => setPath([category])}
                      aria-expanded={active}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 px-1.5 py-1.5 text-left text-[12.5px] transition-colors",
                        active ? "bg-beige/70 text-ink" : "text-ink-soft hover:bg-beige/40 hover:text-ink",
                      )}
                    >
                      <span className="truncate">{category.name}</span>
                      <span className="flex shrink-0 items-center gap-1.5 text-[10px] text-muted">
                        {category.productCount}
                        {category.children?.length ? (
                          <ChevronRight size={11} strokeWidth={1.6} className={cn(active && "text-brown")} />
                        ) : null}
                      </span>
                    </button>
                  </li>
                );
              })}
              {categories.length === 0 ? (
                <li className="px-1.5 py-1.5 text-[12px] text-muted">No categories yet.</li>
              ) : null}
            </ul>
          </div>

          {/*
            Levels 2, 3, 4 … — recursive. A subcategory opens its own column of
            sub-subcategories, and so on, so no level is ever hidden.
          */}
          <div className="min-h-[12rem] border-line md:border-l md:pl-5">
            {path.length ? (
              /*
                Every level at once: one column per step of the drill-down, so
                Women's Shoes → Boots → Chelsea Boots are all on screen together and
                none of them is hidden behind another click.
              */
              <div className="flex flex-wrap gap-x-6 gap-y-4">
                {path.map((node, index) => (
                  <LevelColumn
                    key={node._id}
                    node={node}
                    isLast={index === path.length - 1}
                    onNavigate={onNavigate}
                    onDrill={(child) => setPath((prev) => [...prev.slice(0, index + 1), child])}
                  />
                ))}
              </div>
            ) : (
              <ImageTiles categories={categories} onNavigate={onNavigate} />
            )}
          </div>
        </div>

        {links.length ? (
          <div className="flex flex-wrap gap-x-6 gap-y-1.5 border-t border-line px-5 py-3">
            <span className="text-[9.5px] font-medium uppercase tracking-[0.18em] text-muted">Quick links</span>
            {links.slice(0, 8).map((link) => (
              <Link
                key={`${link.label}-${link.url}`}
                href={link.url}
                onClick={onNavigate}
                className="text-[11px] text-muted transition-colors hover:text-ink"
              >
                {link.label}
              </Link>
            ))}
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

/* ────────────────────────────────────────────────────────────────────────────
   Levels 2+ of the tree.

   The old menu printed only `category.children`, so anything below a
   subcategory (Shoes → Boots → Chelsea, say) was invisible. Each column now
   renders one level, and hovering a node with children appends the next
   column — any depth, no dead ends.
   ──────────────────────────────────────────────────────────────────────────── */

function LevelColumn({
  node,
  isLast,
  onNavigate,
  onDrill,
}: {
  node: NavCategoryNode;
  isLast: boolean;
  onNavigate: () => void;
  onDrill: (node: NavCategoryNode) => void;
}) {
  const kids = node.children ?? [];
  return (
    <div className="min-w-[9.5rem] flex-1">
      <div className="mb-2 flex items-baseline justify-between gap-2 border-b border-line/70 pb-1.5">
        <p className={cn("truncate text-[9.5px] font-medium uppercase tracking-[0.18em]", isLast ? "text-ink" : "text-muted")}>
          {node.name}
        </p>
        <Link
          href={`/categories/${node.slug}`}
          onClick={onNavigate}
          className="flex shrink-0 items-center gap-1 text-[9px] font-medium uppercase tracking-[0.12em] text-brown hover:text-ink"
        >
          All
          <ArrowRight size={9} strokeWidth={1.8} />
        </Link>
      </div>

      {kids.length ? (
        <ul className="space-y-0.5">
          {kids.map((kid) => (
            <Row key={kid._id} node={kid} onNavigate={onNavigate} onDrill={onDrill} />
          ))}
        </ul>
      ) : (
        <p className="py-3 text-[11.5px] leading-relaxed text-muted">
          No subcategories — “All” shows the pieces.
        </p>
      )}
    </div>
  );
}

/** One row of a level. Rows with children open the next column. */
function Row({
  node,
  onNavigate,
  onDrill,
}: {
  node: NavCategoryNode;
  onNavigate: () => void;
  onDrill: (node: NavCategoryNode) => void;
}) {
  const hasKids = Boolean(node.children?.length);

  return (
    <li
      onMouseEnter={() => hasKids && onDrill(node)}
      className="group flex items-center gap-0.5"
    >
      <Link
        href={`/categories/${node.slug}`}
        onClick={onNavigate}
        onFocus={() => hasKids && onDrill(node)}
        className="flex-1 truncate py-1 text-[12.5px] text-ink-soft transition-colors group-hover:text-brown"
      >
        {node.name}
        <span className="ml-1.5 text-[10px] text-muted">{node.productCount}</span>
      </Link>
      {hasKids ? (
        <button
          type="button"
          aria-label={`Open ${node.name}`}
          onClick={() => onDrill(node)}
          className="p-1 text-muted transition-colors hover:text-ink"
        >
          <ChevronRight size={12} strokeWidth={1.7} className="transition-transform group-hover:translate-x-0.5" />
        </button>
      ) : null}
    </li>
  );
}

/** The resting state of a shop menu: four photo tiles. */
function ImageTiles({
  categories,
  onNavigate,
}: {
  categories: NavDropdownCategory[];
  onNavigate: () => void;
}) {
  return (
    <>
      <p className="mb-2 text-[9.5px] font-medium uppercase tracking-[0.18em] text-muted">Featured categories</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {categories.slice(0, 4).map((category) => (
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
      </div>
    </>
  );
}
