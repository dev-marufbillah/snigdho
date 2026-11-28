"use client";

import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, ArrowRight } from "lucide-react";
import { useCart } from "@/store/cart";
import { formatBDT } from "@/lib/utils";
import { ButtonLink } from "@/components/ui";

export default function CartPage() {
  const { items, remove, setQuantity, subtotal } = useCart();
  const total = subtotal();

  return (
    <div className="container-x pb-24 pt-28 md:pt-36">
      <header className="mb-10">
        <p className="eyebrow text-brown">Your selection</p>
        <h1 className="mt-2 font-serif text-[clamp(1.9rem,4vw,2.8rem)]">Shopping Bag</h1>
      </header>

      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-4 border border-dashed border-line py-20 text-center">
          <ShoppingBag size={36} strokeWidth={1} className="text-sand" />
          <h2 className="font-serif text-2xl">Your bag is empty</h2>
          <p className="max-w-sm text-sm text-muted">
            Explore the winter collection and add your first piece.
          </p>
          <ButtonLink href="/shop">Shop Collection</ButtonLink>
        </div>
      ) : (
        <div className="grid gap-10 lg:grid-cols-[1fr_360px]">
          <div>
            <ul className="divide-y divide-line border-y border-line">
              {items.map((item) => (
                <li key={item.key} className="flex gap-4 py-5">
                  <Link href={`/product/${item.slug}`} className="relative h-36 w-28 shrink-0 overflow-hidden bg-beige">
                    {item.image ? (
                      <Image src={item.image} alt={item.name} fill sizes="112px" className="object-cover" />
                    ) : null}
                  </Link>
                  <div className="flex flex-1 flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <Link href={`/product/${item.slug}`} className="text-sm font-medium hover:text-brown">
                          {item.name}
                        </Link>
                        <p className="mt-1 text-[11px] uppercase tracking-[0.14em] text-muted">
                          {[item.size, item.color].filter(Boolean).join(" · ")}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => remove(item.key)}
                        aria-label={`Remove ${item.name}`}
                        className="p-1 text-muted transition-colors hover:text-red-700"
                      >
                        <Trash2 size={15} strokeWidth={1.5} />
                      </button>
                    </div>
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
                      <div className="flex items-center border border-line">
                        <button
                          type="button"
                          onClick={() => setQuantity(item.key, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="px-3 py-2 hover:bg-beige/60"
                        >
                          <Minus size={13} />
                        </button>
                        <span className="min-w-8 text-center text-[13px]">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => setQuantity(item.key, item.quantity + 1)}
                          aria-label="Increase quantity"
                          disabled={item.quantity >= item.maxStock}
                          className="px-3 py-2 hover:bg-beige/60 disabled:opacity-40"
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium">{formatBDT(item.price * item.quantity)}</p>
                        {item.quantity > 1 ? (
                          <p className="text-[11px] text-muted">{formatBDT(item.price)} each</p>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <Link href="/shop" className="mt-6 inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-brown">
              Continue shopping <ArrowRight size={13} />
            </Link>
          </div>

          <aside className="h-fit border border-line bg-white/50 p-6 lg:sticky lg:top-28">
            <h2 className="font-serif text-xl">Order Summary</h2>
            <dl className="mt-5 space-y-3 text-[13px]">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd className="font-medium">{formatBDT(total)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Delivery</dt>
                <dd className="text-right text-muted">Calculated at checkout</dd>
              </div>
              {total >= 3000 ? (
                <p className="bg-emerald-50 px-2.5 py-1.5 text-[11px] text-emerald-800">
                  You qualify for free delivery.
                </p>
              ) : (
                <p className="bg-beige/60 px-2.5 py-1.5 text-[11px] text-ink-soft">
                  Add {formatBDT(3000 - total)} more for free delivery.
                </p>
              )}
            </dl>
            <div className="mt-4 flex items-baseline justify-between border-t border-line pt-4">
              <span className="text-[11px] uppercase tracking-[0.16em]">Total</span>
              <span className="text-lg font-medium">{formatBDT(total)}</span>
            </div>
            <ButtonLink href="/checkout" className="mt-6 w-full">
              Proceed to Checkout
            </ButtonLink>
            <p className="mt-3 text-center text-[10.5px] text-muted">
              Cash on Delivery available · Secure checkout
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}
