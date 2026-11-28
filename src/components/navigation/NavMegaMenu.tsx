"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Image as ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { NavDropdownCategory, NavDropdownCollection } from "@/types";

/**
 * The panel that opens under a nav item.
 *
 * When real categories (or collections) are available we show a wide, image-led
 * mega menu — photo tiles with names, exactly like browsing the category page.
 * With no imagery to show we fall back to the compact text dropdown.
 */
export function NavMegaMenu({
  kind,
  categories = [],
  collections = [],
  links,
  browseHref,
  onNavigate,
}: {
  kind: "shop" | "collections" | "simple";
  categories?: NavDropdownCategory[];
  collections?: NavDropdownCollection[];
  links: { label: string; url: string }[];
  browseHref: string;
  onNavigate: () => void;
}) {
  if (kind === "simple") {
    return (
      <div className="border border-line bg-ivory p-2 shadow-[0_18px_50px_-24px_rgba(28,25,23,0.45)]">
        <Link
          href={browseHref}
          onClick={onNavigate}
          className="mb-1 flex items-center justify-between border-b border-line/70 px-3 py-2.5 text-[11px] font-medium uppercase tracking-[0.14em] text-brown hover:text-ink"
        >
          View all
          <ArrowRight size={12} strokeWidth={1.6} />
        </Link>
        {links.map((child) => (
          <Link
            key={`${child.label}-${child.url}`}
            href={child.url}
            onClick={onNavigate}
            className="block px-3 py-2.5 text-[13px] text-ink-soft transition-colors hover:bg-beige/60 hover:text-ink"
          >
            {child.label}
          </Link>
        ))}
      </div>
    );
  }

  const tiles =
    kind === "shop"
      ? categories.slice(0, 5).map((category) => ({
          key: category._id,
          href: `/categories/${category.slug}`,
          image: category.image,
          title: category.name,
          meta: `${category.productCount} ${category.productCount === 1 ? "piece" : "pieces"}`,
        }))
      : collections.slice(0, 4).map((collection) => ({
          key: collection._id,
          href: `/collections/${collection.slug}`,
          image: collection.banner,
          title: collection.name,
          meta: "Collection",
        }));

  if (!tiles.length) {
    return (
      <div className="border border-line bg-ivory p-2 shadow-[0_18px_50px_-24px_rgba(28,25,23,0.45)]">
        <Link
          href={browseHref}
          onClick={onNavigate}
          className="flex items-center justify-between px-3 py-2.5 text-[11px] font-medium uppercase tracking-[0.14em] text-brown hover:text-ink"
        >
          Browse all
          <ArrowRight size={12} strokeWidth={1.6} />
        </Link>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "border border-line bg-ivory shadow-[0_24px_60px_-28px_rgba(28,25,23,0.5)]",
        kind === "shop" ? "w-[min(46rem,calc(100vw-4rem))]" : "w-[min(34rem,calc(100vw-4rem))]",
      )}
    >
      <div className="flex items-center justify-between border-b border-line px-5 py-3">
        <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-muted">
          {kind === "shop" ? "Shop by category" : "Curated collections"}
        </p>
        <Link
          href={browseHref}
          onClick={onNavigate}
          className="flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[0.14em] text-brown hover:text-ink"
        >
          View all
          <ArrowRight size={11} strokeWidth={1.6} />
        </Link>
      </div>

      <div className={cn("grid gap-3 p-4", kind === "shop" ? "grid-cols-5" : "grid-cols-4")}>
        {tiles.map((tile) => (
          <Link key={tile.key} href={tile.href} onClick={onNavigate} className="group block">
            <div className="relative aspect-[4/5] overflow-hidden bg-beige">
              {tile.image ? (
                <Image
                  src={tile.image}
                  alt={tile.title}
                  fill
                  sizes="180px"
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.05]"
                />
              ) : (
                <span className="flex h-full items-center justify-center text-muted">
                  <ImageIcon size={18} strokeWidth={1.3} />
                </span>
              )}
              <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-ink/70 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
              <span className="absolute bottom-2 right-2 flex h-6 w-6 translate-y-1 items-center justify-center rounded-full bg-ivory text-ink opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                <ArrowUpRight size={12} strokeWidth={1.7} />
              </span>
            </div>
            <p className="mt-2 font-serif text-[14px] leading-tight text-ink">{tile.title}</p>
            <p className="mt-0.5 text-[9.5px] uppercase tracking-[0.14em] text-muted">{tile.meta}</p>
          </Link>
        ))}
      </div>

      {links.length ? (
        <div className="flex flex-wrap gap-x-5 gap-y-1 border-t border-line px-5 py-3">
          {links.map((child) => (
            <Link
              key={`${child.label}-${child.url}`}
              href={child.url}
              onClick={onNavigate}
              className="text-[11.5px] text-muted transition-colors hover:text-ink"
            >
              {child.label}
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}
