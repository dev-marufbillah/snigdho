"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { formatBDT } from "@/lib/utils";
import { readRecentlyViewed, type RecentProduct } from "./RecentlyViewed";

/** Shows the shopper's own history — nothing renders until the browser tells us. */
export function RecentlyViewedRail() {
  const [items, setItems] = useState<RecentProduct[]>([]);
  const pathname = usePathname();

  useEffect(() => {
    const sync = () => {
      const current = pathname.startsWith("/product/") ? pathname.split("/")[2] : null;
      setItems(readRecentlyViewed().filter((item) => item.slug !== current));
    };
    sync();
    window.addEventListener("snigdho:recently-viewed", sync);
    return () => window.removeEventListener("snigdho:recently-viewed", sync);
  }, [pathname]);

  if (items.length === 0) return null;

  return (
    <section className="border-t border-line py-12">
      <div className="mb-6 flex items-end justify-between gap-4">
        <h2 className="font-serif text-xl">Recently viewed</h2>
        <Link href="/shop" className="text-[11px] uppercase tracking-[0.12em] text-muted hover:text-ink">
          Shop all
        </Link>
      </div>
      <div className="-mx-1 flex snap-x gap-3 overflow-x-auto pb-2">
        {items.map((item) => (
          <Link
            key={item.id}
            href={`/product/${item.slug}`}
            className="group w-[46%] shrink-0 snap-start px-1 sm:w-[31%] lg:w-[15.5%]"
          >
            <div className="relative aspect-[3/4] overflow-hidden bg-beige">
              {item.image ? (
                <Image
                  src={item.image}
                  alt={item.name}
                  fill
                  sizes="(max-width: 640px) 46vw, 16vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
              ) : null}
            </div>
            <h3 className="mt-2.5 truncate text-[12.5px] text-ink">{item.name}</h3>
            <p className="text-[12px] text-muted">{formatBDT(item.price)}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
