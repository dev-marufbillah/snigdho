"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Heart, Minus, Plus, ShoppingBag, Truck, RotateCcw, ShieldCheck, Star } from "lucide-react";
import { toast } from "sonner";
import { useCart } from "@/store/cart";
import { isSignedIn, loginHref } from "@/lib/authGate";
import { cn, formatBDT, discountPercent } from "@/lib/utils";
import { SizeGuide } from "./SizeGuide";
import type { ProductDetailData } from "@/types";

export function BuyBox({
  product,
  isSaved = false,
  signedIn = false,
}: {
  product: ProductDetailData;
  isSaved?: boolean;
  /** Server-rendered session state; the client re-checks before a write. */
  signedIn?: boolean;
}) {
  const router = useRouter();
  const add = useCart((s) => s.add);
  const openCart = useCart((s) => s.open);

  const sizes = useMemo(() => {
    if (product.variants.length) return [...new Set(product.variants.map((v) => v.size))];
    return product.sizes;
  }, [product]);

  const [size, setSize] = useState<string>(sizes[0] ?? "");
  const [color, setColor] = useState<string>(product.colors[0]?.name ?? "");
  const [quantity, setQuantity] = useState(1);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(isSaved);

  const variant = useMemo(() => {
    if (!product.variants.length) return null;
    return (
      product.variants.find((v) => v.size === size && v.color === color) ??
      product.variants.find((v) => v.size === size) ??
      null
    );
  }, [product.variants, size, color]);

  const price = variant?.price ?? product.price;
  const maxStock = variant ? variant.stock : product.stock;
  const soldOut = maxStock <= 0;
  const off = discountPercent(price, product.compareAtPrice ?? undefined);
  const lowStock = maxStock > 0 && maxStock <= 5;

  const colorOptions = useMemo(() => {
    if (!product.variants.length) return product.colors;
    return product.colors.length
      ? product.colors
      : [...new Set(product.variants.map((v) => v.color))].map((name) => ({ name, hex: product.variants.find((v) => v.color === name)?.colorHex ?? "#d8cbb8" }));
  }, [product]);

  async function addToCart(redirect?: boolean) {
    if (soldOut) {
      toast.error("This option is out of stock.");
      return;
    }
    if (!(await requireAccount())) return;
    add(
      {
        productId: product._id,
        slug: product.slug,
        name: product.name,
        image: product.images[0],
        price,
        compareAtPrice: product.compareAtPrice ?? undefined,
        size,
        color,
        quantity,
        maxStock,
      },
      { silent: true },
    );
    toast.success(`${product.name} added to your bag`);
    if (redirect) router.push("/checkout");
    else openCart();
  }

  /** Add to bag and wishlist are members-only: no account, no action. */
  async function requireAccount(): Promise<boolean> {
    if (signedIn) return true;
    const check = await isSignedIn();
    if (check) return true;
    toast.error("Please sign in to continue.");
    router.push(loginHref(`/product/${product.slug}`));
    return false;
  }

  async function toggleWishlist() {
    if (!(await requireAccount())) return;
    setSaving(true);
    try {
      const res = await fetch("/api/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: [product._id] }),
      });
      const json = (await res.json()) as { ok: boolean; data?: { saved: boolean }; error?: string };
      if (res.status === 401) {
        toast.error("Please sign in to save items.");
        router.push(`/login?next=/product/${product.slug}`);
        return;
      }
      if (!json.ok) throw new Error(json.error ?? "Could not save item.");
      setSaved(Boolean(json.data?.saved));
      toast.success(json.data?.saved ? "Saved to wishlist" : "Removed from wishlist");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save item.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      {product.categoryName ? (
        <p className="mb-3 text-[11px] uppercase tracking-[0.2em] text-muted">{product.categoryName}</p>
      ) : null}
      <h1 className="font-serif text-[clamp(1.7rem,3.6vw,2.6rem)] leading-[1.1]">{product.name}</h1>

      <div className="mt-3 flex items-center gap-3">
        {product.ratingCount > 0 ? (
          <span className="flex items-center gap-1 text-[12px] text-ink-soft">
            <Star size={13} className="fill-brown text-brown" />
            {product.ratingAverage?.toFixed(1)}
            <span className="text-muted">({product.ratingCount})</span>
          </span>
        ) : (
          <span className="text-[12px] text-muted">No reviews yet</span>
        )}
        <span className="text-[11px] uppercase tracking-[0.14em] text-muted">SKU {product.sku}</span>
      </div>

      <div className="mt-5 flex items-baseline gap-3">
        <span className="text-2xl font-medium">{formatBDT(price)}</span>
        {product.compareAtPrice && product.compareAtPrice > price ? (
          <>
            <span className="text-base text-muted line-through">{formatBDT(product.compareAtPrice)}</span>
            <span className="bg-brown/10 px-2 py-0.5 text-[11px] font-medium text-brown">−{off}%</span>
          </>
        ) : null}
      </div>

      {product.shortDescription ? (
        <p className="mt-5 text-[13.5px] leading-relaxed text-ink-soft">{product.shortDescription}</p>
      ) : null}

      {/* Size */}
      {sizes.length ? (
        <div className="mt-7">
          <div className="mb-2.5 flex items-center justify-between gap-3">
            <span className="text-[11px] font-medium uppercase tracking-[0.18em]">Size</span>
            <SizeGuide availableSizes={sizes} />
          </div>
          <div className="flex flex-wrap gap-2">
            {sizes.map((option) => {
              const optionStock = product.variants.length
                ? product.variants
                    .filter((v) => v.size === option)
                    .reduce((sum, v) => sum + v.stock, 0)
                : product.stock;
              const disabled = optionStock <= 0;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setSize(option)}
                  disabled={disabled}
                  aria-pressed={size === option}
                  className={cn(
                    "min-w-11 border px-3 py-2 text-[12px] transition-colors",
                    size === option ? "border-ink bg-ink text-ivory" : "border-line text-ink-soft hover:border-ink",
                    disabled && "cursor-not-allowed border-line/60 text-muted/50 line-through hover:border-line/60",
                  )}
                >
                  {option}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Colour */}
      {colorOptions.length ? (
        <div className="mt-6">
          <span className="mb-2.5 block text-[11px] font-medium uppercase tracking-[0.18em]">
            Colour {color ? <span className="text-muted normal-case tracking-normal">— {color}</span> : null}
          </span>
          <div className="flex flex-wrap gap-2.5">
            {colorOptions.map((option) => (
              <button
                key={option.name}
                type="button"
                onClick={() => setColor(option.name)}
                aria-pressed={color === option.name}
                aria-label={option.name}
                title={option.name}
                className={cn(
                  "h-8 w-8 rounded-full border transition-all",
                  color === option.name
                    ? "border-ink ring-1 ring-ink ring-offset-2 ring-offset-ivory"
                    : "border-line hover:border-ink/50",
                )}
                style={{ background: option.hex }}
              />
            ))}
          </div>
        </div>
      ) : null}

      {/* Stock state */}
      <div className="mt-5 text-[12px]">
        {soldOut ? (
          <span className="text-red-700">Out of stock</span>
        ) : lowStock ? (
          <span className="text-brown">Only {maxStock} left in stock</span>
        ) : (
          <span className="flex items-center gap-1.5 text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" /> In stock
          </span>
        )}
      </div>

      {/* Quantity + actions */}
      <div className="mt-6 flex items-stretch gap-3">
        <div className="flex items-center border border-line">
          <button
            type="button"
            aria-label="Decrease quantity"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="px-3 py-3 text-ink-soft hover:bg-beige/60"
          >
            <Minus size={14} />
          </button>
          <span className="min-w-9 text-center text-sm" aria-live="polite">{quantity}</span>
          <button
            type="button"
            aria-label="Increase quantity"
            onClick={() => setQuantity((q) => Math.min(maxStock || 1, q + 1))}
            className="px-3 py-3 text-ink-soft hover:bg-beige/60"
          >
            <Plus size={14} />
          </button>
        </div>
        <button
          type="button"
          onClick={() => void addToCart(false)}
          disabled={soldOut}
          className="flex flex-1 items-center justify-center gap-2 rounded-full bg-brown-dark text-[12.5px] font-medium uppercase tracking-[0.12em] text-ivory transition-colors hover:bg-ink disabled:opacity-40"
        >
          <ShoppingBag size={15} /> Add to Bag
        </button>
        <button
          type="button"
          onClick={() => void toggleWishlist()}
          disabled={saving}
          aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
          aria-pressed={saved}
          className="flex w-12 items-center justify-center border border-line transition-colors hover:border-ink"
        >
          <Heart size={16} className={saved ? "fill-brown text-brown" : "text-ink-soft"} />
        </button>
      </div>

      <button
        type="button"
        onClick={() => void addToCart(true)}
        disabled={soldOut}
        className="mt-3 w-full border border-ink py-3.5 text-[12.5px] font-medium uppercase tracking-[0.12em] text-ink transition-colors hover:bg-ink hover:text-ivory disabled:opacity-40"
      >
        Buy Now
      </button>

      <ul className="mt-8 space-y-3 border-t border-line pt-6 text-[12px] text-ink-soft">
        <li className="flex items-center gap-2.5">
          <Truck size={15} strokeWidth={1.4} className="text-brown" />
          Free delivery on orders over ৳3,000 · Inside Dhaka 1–2 days
        </li>
        <li className="flex items-center gap-2.5">
          <RotateCcw size={15} strokeWidth={1.4} className="text-brown" />
          {product.returnPolicy || "7-day exchange on unworn items with tags"}
        </li>
        <li className="flex items-center gap-2.5">
          <ShieldCheck size={15} strokeWidth={1.4} className="text-brown" />
          Cash on Delivery available across all 64 districts
        </li>
      </ul>
    </div>
  );
}
