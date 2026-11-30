"use client";

import { useEffect } from "react";

export interface RecentProduct {
  id: string;
  slug: string;
  name: string;
  price: number;
  image: string;
}

const KEY = "snigdho:recently-viewed";
const LIMIT = 8;

export function readRecentlyViewed(): RecentProduct[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RecentProduct[]) : [];
  } catch {
    return [];
  }
}

/** Records the product currently being viewed. Non-blocking, never throws. */
export function RecordRecentlyViewed({ product }: { product: RecentProduct }) {
  useEffect(() => {
    try {
      const existing = readRecentlyViewed().filter((item) => item.id !== product.id);
      const next = [product, ...existing].slice(0, LIMIT);
      window.localStorage.setItem(KEY, JSON.stringify(next));
      window.dispatchEvent(new Event("snigdho:recently-viewed"));
    } catch {
      /* private mode or quota — silently skip */
    }
  }, [product]);

  return null;
}
