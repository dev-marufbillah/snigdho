"use client";

import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useCart } from "@/store/cart";
import { formatBDT, cn } from "@/lib/utils";
import { ButtonLink } from "@/components/ui";
import { useEffect } from "react";

export function CartDrawer() {
  const { items, isOpen, close, remove, setQuantity, subtotal } = useCart();
  const total = subtotal();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  return (
    <div
      className={cn("fixed inset-0 z-[70]", isOpen ? "pointer-events-auto" : "pointer-events-none")}
      aria-hidden={!isOpen}
    >
      <div
        className={cn(
          "absolute inset-0 bg-ink/45 transition-opacity duration-300",
          isOpen ? "opacity-100" : "opacity-0",
        )}
        onClick={close}
      />
      <aside
        role="dialog"
        aria-label="Shopping cart"
        aria-modal="true"
        className={cn(
          "absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-ivory shadow-2xl transition-transform duration-400",
          isOpen ? "translate-x-0" : "translate-x-full",
        )}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="flex items-center gap-2 font-serif text-lg">
            <ShoppingBag size={17} strokeWidth={1.4} /> Your Bag
            <span className="text-xs text-muted">({items.length})</span>
          </h2>
          <button type="button" onClick={close} aria-label="Close cart" className="p-1 text-ink-soft hover:text-ink">
            <X size={19} strokeWidth={1.5} />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
            <ShoppingBag size={34} strokeWidth={1} className="text-sand" />
            <p className="font-serif text-xl">Your bag is empty</p>
            <p className="text-sm text-muted">Discover our winter collection and add your favourites.</p>
            <ButtonLink href="/shop" variant="primary" onClick={close}>
              Shop Collection
            </ButtonLink>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-5 py-4">
              <ul className="space-y-4">
                {items.map((item) => (
                  <li key={item.key} className="flex gap-3 border-b border-line/70 pb-4">
                    <Link
                      href={`/product/${item.slug}`}
                      onClick={close}
                      className="relative h-24 w-20 shrink-0 overflow-hidden bg-beige"
                    >
                      {item.image ? (
                        <Image src={item.image} alt={item.name} fill sizes="80px" className="object-cover" />
                      ) : null}
                    </Link>
                    <div className="flex flex-1 flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/product/${item.slug}`}
                          onClick={close}
                          className="text-[13.5px] font-medium leading-snug hover:text-brown"
                        >
                          {item.name}
                        </Link>
                        <button
                          type="button"
                          aria-label={`Remove ${item.name}`}
                          onClick={() => remove(item.key)}
                          className="p-1 text-muted hover:text-red-700"
                        >
                          <Trash2 size={14} strokeWidth={1.5} />
                        </button>
                      </div>
                      <p className="mt-0.5 text-[11px] uppercase tracking-[0.12em] text-muted">
                        {[item.size, item.color].filter(Boolean).join(" · ")}
                      </p>
                      <div className="mt-auto flex items-center justify-between pt-2">
                        <div className="flex items-center border border-line">
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            onClick={() => setQuantity(item.key, item.quantity - 1)}
                            className="px-2 py-1 text-ink-soft hover:bg-beige"
                          >
                            <Minus size={12} />
                          </button>
                          <span className="min-w-7 text-center text-xs">{item.quantity}</span>
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            onClick={() => setQuantity(item.key, item.quantity + 1)}
                            className="px-2 py-1 text-ink-soft hover:bg-beige"
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                        <span className="text-sm font-medium">{formatBDT(item.price * item.quantity)}</span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-line bg-white/50 px-5 py-4">
              <div className="mb-1 flex items-center justify-between text-sm">
                <span className="text-muted">Subtotal</span>
                <span className="font-medium">{formatBDT(total)}</span>
              </div>
              <p className="mb-4 text-[11px] text-muted">Delivery charge calculated at checkout.</p>
              <div className="grid gap-2">
                <ButtonLink href="/checkout" onClick={close} className="w-full">
                  Checkout
                </ButtonLink>
                <ButtonLink href="/cart" onClick={close} variant="outline" className="w-full">
                  View Cart
                </ButtonLink>
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
