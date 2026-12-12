"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Check, Truck, X } from "lucide-react";
import { formatBDT } from "@/lib/utils";

/**
 * Free-delivery rail, the way Aarong's basket does it — but as a quiet ivory bar instead of a
 * shouting banner.
 *
 * WHAT IT DOES
 *   Sits at the bottom of the viewport while a shopper is actually shopping (home, catalogue,
 *   product, cart) and shows exactly how much more is needed for free delivery, with a hairline
 *   progress meter. It disappears on checkout, account and admin, where it would only be noise, and
 *   it can be dismissed for the rest of the session.
 *
 * HOW IT KNOWS THE NUMBERS
 *   The server renders the shipping promise (threshold + both rates) into the DOM as JSON on
 *   `body[data-shipping-promise]`, so this component never fetches anything and adds zero
 *   requests to the page. The cart total comes from the same store the header badge reads.
 *
 * WHY IT IS NOT ON EVERY PAGE
 *   A sticky store-wide bar costs attention. It only earns that on buying screens, and it hides
 *   itself once the threshold is reached — the reward, not the nag.
 */
export function ShippingRail({
  promise: serverPromise,
}: {
  promise: { freeShippingThreshold: number; insideDhaka: number };
}) {
  const pathname = usePathname();
  const promise =
    serverPromise.freeShippingThreshold > 0
      ? { threshold: serverPromise.freeShippingThreshold, insideDhaka: serverPromise.insideDhaka ?? 0 }
      : null;
  const [subtotal, setSubtotal] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    try {
      /* Respect a previous dismissal for this session only — a new visit gets the reminder back. */
      if (sessionStorage.getItem("snigdho:shipping-rail") === "hidden") setDismissed(true);
    } catch {
      /* private mode: never persisted, so never dismissed */
    }
  }, []);

  // Subscribe to the cart store without pulling in its full API (same source as the header badge).
  useEffect(() => {
    let store: { getState: () => { subtotal?: number }; subscribe?: (fn: () => void) => () => void } | null = null;
    import("@/store/cart").then((mod) => {
      const api = (mod as unknown as { useCart?: { getState?: () => { subtotal?: number }; subscribe?: (fn: () => void) => () => void } }).useCart;
      if (!api?.getState) return;
      store = api as unknown as typeof store;
      const read = () => setSubtotal(api.getState?.().subtotal ?? 0);
      read();
      const unsub = api.subscribe?.(read);
      store = Object.assign(api, { _unsub: unsub }) as typeof store;
    });
    return () => {
      const unsub = (store as unknown as { _unsub?: () => void } | null)?._unsub;
      if (unsub) unsub();
    };
  }, []);

  const isShoppingScreen = /^\/(shop|categories|collections|product|search|cart|men|women|sale|new-arrivals|best-sellers)/.test(
    pathname ?? "",
  );
  const visible = Boolean(promise) && !dismissed && isShoppingScreen;
  if (!promise || !visible) return null;

  const remaining = Math.max(0, promise.threshold - subtotal);
  const progress = Math.min(100, promise.threshold > 0 ? (subtotal / promise.threshold) * 100 : 0);
  const reached = remaining === 0;

  const dismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem("snigdho:shipping-rail", "hidden");
    } catch {
      /* private mode — dismiss for this view only */
    }
  };

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-3 sm:px-4 sm:pb-4"
      role="status"
      aria-live="polite"
    >
      <div className="pointer-events-auto flex w-full max-w-[46rem] items-center gap-3 border border-ink/12 bg-ivory/95 px-3.5 py-2.5 shadow-[0_18px_40px_-30px_rgba(25,21,18,0.7)] backdrop-blur-md sm:px-5">
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
            reached ? "bg-[#3d2a1f] text-ivory" : "bg-ink/6 text-ink"
          }`}
          aria-hidden
        >
          {reached ? <Check size={14} strokeWidth={2} /> : <Truck size={14} strokeWidth={1.6} />}
        </span>

        <div className="min-w-0 flex-1">
          <p className="truncate text-[11.5px] leading-tight text-ink">
            {reached ? (
              <span className="font-medium">Free delivery unlocked</span>
            ) : (
              <>
                <span className="font-medium">{formatBDT(remaining)}</span>
                <span className="text-ink-soft"> more for free delivery</span>
              </>
            )}
            <span className="hidden text-ink-soft sm:inline">
              {" "}
              · otherwise {formatBDT(promise.insideDhaka)} inside Dhaka
            </span>
          </p>
          <div className="mt-1.5 h-px w-full bg-ink/12" aria-hidden>
            <div
              className="h-px bg-[#3d2a1f] transition-[width] duration-500 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={dismiss}
          aria-label="Hide delivery notice"
          className="shrink-0 p-1.5 text-ink-soft/70 transition-colors hover:text-ink"
        >
          <X size={13} strokeWidth={1.8} />
        </button>
      </div>
    </div>
  );
}
