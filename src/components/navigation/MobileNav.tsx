"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ChevronDown, Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import type { NavCategoryNode, NavDropdownCollection, NavLink } from "@/types";

/**
 * The phone menu.
 *
 * The old drawer printed every link at once — top-level items, the whole category
 * tree and the admin "children" links all in one 3,900px flat scroll. Home sat on the
 * very first line while Shop / Men's / Women's were buried hundreds of pixels down, so
 * nothing read as tapable and sections blurred into each other.
 *
 * Now it is an accordion: one row per top-level item, 48px tall, only one section open
 * at a time, and inside a section the categories (and their sub-levels, to any depth)
 * are 44px rows that expand on tap.
 */
export function MobileNav({
  nav,
  categoriesFor,
  kindFor,
  collections,
  onNavigate,
}: {
  nav: NavLink[];
  /** The shop's own categories (men-only, women-only or all), already filtered. */
  categoriesFor: (item: NavLink) => NavCategoryNode[];
  /** Which panel a top-level item gets — only "shop" items carry a category tree. */
  kindFor: (item: NavLink) => "shop" | "collections" | "simple";
  collections: NavDropdownCollection[];
  onNavigate: () => void;
}) {
  const [openSection, setOpenSection] = useState<string | null>(null);

  /**
   * Opening a section remounts its category tree (key below), so whatever a visitor had
   * expanded in a previous section is gone — including any `open` state left behind by a
   * section only 1px tall while collapsed.
   */

  return (
    <nav aria-label="Mobile" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6 pt-2">
      <ul>
        {nav.map((item) => {
          const kind = kindFor(item);
          // Only real shop sections get the tree: Home / About / Contact used to inherit
          // it too, which put a "Show … subcategories" button on every plain link.
          const tree = kind === "shop" ? categoriesFor(item) : [];
          const isShop = tree.length > 0;
          const isCollections = kind === "collections" && collections.length > 0;
          const expandable = isShop || isCollections;
          const open = openSection === item.label;

          if (!expandable) {
            return (
              <li key={item.label} className="border-b border-line/70">
                <Link
                  href={item.url}
                  onClick={onNavigate}
                  className="flex min-h-[48px] items-center justify-between py-3 font-serif text-[17px] text-ink"
                >
                  {item.label}
                  <ArrowRight size={15} strokeWidth={1.4} className="text-muted" />
                </Link>
              </li>
            );
          }

          return (
            <li key={item.label} className="border-b border-line/70">
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpenSection(open ? null : item.label)}
                className="flex min-h-[48px] w-full items-center justify-between py-3 text-left font-serif text-[17px] text-ink"
              >
                {item.label}
                <span className="flex h-7 w-7 shrink-0 items-center justify-center border border-line text-ink-soft">
                  {open ? <Minus size={13} strokeWidth={1.6} /> : <Plus size={13} strokeWidth={1.6} />}
                </span>
              </button>

              <div
                className={cn(
                  "grid transition-[grid-template-rows] duration-300",
                  open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                )}
              >
                {/* `min-h-0` is required: without it the inner block keeps its min-content
                    height and the collapsed (0fr) row never actually closes. */}
                <div className="min-h-0 overflow-hidden" aria-hidden={!open} inert={!open}>
                  <div className="pb-3">
                    <Link
                      href={item.url}
                      onClick={onNavigate}
                      className="mb-1 flex min-h-[40px] items-center justify-between border-y border-line bg-ivory-deep/50 px-3 text-[11px] uppercase tracking-[0.14em] text-brown"
                    >
                      {item.label === "Shop" ? "All products" : `All of ${item.label}`}
                      <ArrowRight size={12} strokeWidth={1.6} />
                    </Link>

                    {isShop ? (
                      <ul key={item.label}>
                        {tree.map((node) => (
                          <li key={node._id} className="border-b border-line/50 last:border-0">
                            <CategoryRow node={node} depth={0} onNavigate={onNavigate} />
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <ul>
                        {collections.map((collection) => (
                          <li key={collection._id} className="border-b border-line/50 last:border-0">
                            <Link
                              href={`/collections/${collection.slug}`}
                              onClick={onNavigate}
                              className="flex min-h-[44px] items-center text-[13.5px] text-ink-soft"
                            >
                              {collection.name}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * One category. Tapping the name navigates; the +/- on the right opens its own
 * subcategories, which are laid out one level deeper — to any depth.
 */
function CategoryRow({
  node,
  depth,
  onNavigate,
}: {
  node: NavCategoryNode;
  depth: number;
  onNavigate: () => void;
}) {
  const [open, setOpen] = useState(false);
  const kids = node.children ?? [];

  return (
    <>
      <div className="flex items-stretch" style={{ paddingLeft: depth * 14 }}>
        <Link
          href={`/categories/${node.slug}`}
          onClick={onNavigate}
          className={cn(
            "flex min-h-[44px] flex-1 items-center gap-2",
            depth === 0 ? "text-[13.5px] text-ink-soft" : "text-[12.5px] text-muted",
          )}
        >
          <span className="truncate">{node.name}</span>
          <span className="text-[10px] text-muted/70">{node.productCount}</span>
        </Link>
        {kids.length ? (
          <button
            type="button"
            aria-label={`${open ? "Hide" : "Show"} ${node.name} subcategories`}
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
            className="flex w-11 shrink-0 items-center justify-center text-muted"
          >
            <ChevronDown size={14} strokeWidth={1.6} className={cn("transition-transform", open && "rotate-180")} />
          </button>
        ) : null}
      </div>

      {kids.length && open ? (
        <ul className="border-l border-line/70" style={{ marginLeft: depth * 14 + 6 }}>
          {kids.map((kid) => (
            <li key={kid._id} className="border-b border-line/40 last:border-0">
              <CategoryRow node={kid} depth={depth + 1} onNavigate={onNavigate} />
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}
