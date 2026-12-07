"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Banknote, Loader2, Tag, Truck } from "lucide-react";
import { useCart } from "@/store/cart";
import { formatBDT, cn } from "@/lib/utils";
import { Field, inputClass, Button } from "@/components/ui";
import { checkoutSchema } from "@/lib/validations";
import { BD_DISTRICTS } from "@/lib/constants/bd";
import {
  BankLogo,
  BkashLogo,
  CardNetworksLogo,
  NagadLogo,
  paymentLogoSrc,
  type PaymentLogos,
} from "@/components/shared/PaymentLogos";
import type { z } from "zod";

type FormValues = z.infer<typeof checkoutSchema>;

export interface QuoteLine {
  productId: string;
  name: string;
  image?: string;
  size: string;
  color: string;
  price: number;
  quantity: number;
  lineTotal: number;
  issue?: string;
}

interface Quote {
  lines: QuoteLine[];
  subtotal: number;
  shippingCharge: number;
  freeShippingApplied: boolean;
  freeShippingThreshold: number;
  estimatedDelivery: string;
  total: number;
}

export function CheckoutForm({
  defaultValues,
  codEnabled,
  onlinePaymentEnabled = false,
  onlinePaymentTestMode = false,
  paymentNotice,
  manualPayments,
}: {
  defaultValues?: Partial<FormValues["customer"]> & Partial<{ address: string; district: string; city: string }>;
  codEnabled: boolean;
  /** True when gateway credentials are configured — otherwise the option is shown as unavailable. */
  onlinePaymentEnabled?: boolean;
  /** True while the gateway is a sandbox — the shopper must be told this. */
  onlinePaymentTestMode?: boolean;
  /** Message shown after returning from a cancelled/failed payment. */
  paymentNotice?: string;
  /**
   * Manual payment details from Admin → Settings → Payments. When a wallet is configured the
   * shopper sends the money himself and types the transaction id — no gateway account needed.
   */
  manualPayments?: {
    bkash: { enabled: boolean; number: string; accountType: string; instructions: string };
    nagad: { enabled: boolean; number: string; accountType: string; instructions: string };
    bank: {
      enabled: boolean;
      bankName: string;
      accountName: string;
      accountNumber: string;
      branch: string;
      routingNumber: string;
      instructions: string;
    };
    /** Owner-supplied brand artwork; empty means the official file. */
    logos?: PaymentLogos;
  };
}) {
  const router = useRouter();
  const { items, clear } = useCart();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [coupon, setCoupon] = useState("");
  const [couponApplied, setCouponApplied] = useState<{ code: string; discount: number } | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      customer: {
        name: defaultValues?.name ?? "",
        phone: defaultValues?.phone ?? "",
        email: defaultValues?.email ?? "",
      },
      shippingAddress: {
        district: defaultValues?.district ?? "Dhaka",
        city: defaultValues?.city ?? "",
        area: "",
        address: defaultValues?.address ?? "",
        note: "",
      },
      items: [],
      paymentMethod: "cod",
    },
  });

  const district = watch("shippingAddress.district");
  const method = watch("paymentMethod");
  const wallet =
    manualPayments && (method === "bkash" || method === "nagad") ? manualPayments[method] : null;
  const bank = manualPayments?.bank;
  const logos = manualPayments?.logos;
  const bkashLogoSrc = paymentLogoSrc(logos, "bkash");
  const nagadLogoSrc = paymentLogoSrc(logos, "nagad");
  const bankLogoSrc = paymentLogoSrc(logos, "bank");
  const bkashReady = Boolean(manualPayments?.bkash.enabled && manualPayments.bkash.number);
  const nagadReady = Boolean(manualPayments?.nagad.enabled && manualPayments.nagad.number);
  /*
   * A switched-off wallet is not shown at all. It used to stay on screen as a greyed "not available
   * yet" card, which looks like a broken shop — the owner's on/off switch should mean gone, the same
   * way the bank row disappears until it has an account number.
   */
  const showBkash = Boolean(manualPayments?.bkash.enabled && manualPayments.bkash.number);
  const showNagad = Boolean(manualPayments?.nagad.enabled && manualPayments.nagad.number);
  /*
   * Keep the 2 × 2 block tidy: a wallet card and the card/bank block share a row, so when only one
   * wallet is live the pair becomes wallet + card/bank. Two live wallets means three tiles, and the
   * card/bank block (which holds two choices) takes the last slot on its own row.
   */
  const walletCount = Number(showBkash) + Number(showNagad);

  /*
   * The switch alone decides: a shop that has turned bank transfer on sees the tile, and if the
   * account details are not filled in yet the panel below says so gracefully instead of vanishing
   * (which used to leave a hole in the grid the owner then had to work around).
   */
  const showBank = Boolean(manualPayments?.bank.enabled);
  /**
   * How many real choices sit above the card tile. Bank slots in right after the wallets — that is
   * the cell the owner pointed at in the screenshot — so an odd count makes the card tile span the
   * row rather than leave an empty half.
   */
  const tilesAboveCard = Number(codEnabled) + walletCount + Number(showBank);
  /**
   * Two columns, so the card tile alone on the last row (an even number of tiles above it) must
   * span both columns — that is exactly what the owner asked for. Anything else stays a tile.
   */
  const cardSpansRow = tilesAboveCard % 2 === 0;

  /**
   * If the owner switches Cash on Delivery off, the default form value ("cod") would submit a
   * method the shop no longer offers. Drop the form onto the first real choice instead, and if the
   * shop has no method at all say so plainly rather than show an empty grid.
   */
  const noMethods = !codEnabled && walletCount === 0 && !showBank && !onlinePaymentEnabled;
  /** The card tile speaks about the methods that exist, so it must not promise a dead one. */
  const cardFooterNote = codEnabled
    ? "coming soon. Use Cash on Delivery, a wallet or a bank transfer."
    : "coming soon. Use a wallet or a bank transfer above.";
  useEffect(() => {
    if (!codEnabled && method === "cod") {
      const next = showBkash ? "bkash" : showNagad ? "nagad" : showBank ? "bank" : onlinePaymentEnabled ? "card" : "cod";
      setValue("paymentMethod", next, { shouldValidate: false });
    }
  }, [codEnabled, method, showBkash, showNagad, showBank, onlinePaymentEnabled, setValue]);
  /** Amount the shopper must send for a manual payment (browser estimate; the server re-prices). */
  const payable =
    Math.max(0, (quote?.subtotal ?? 0) - (couponApplied?.discount ?? 0)) + (quote?.shippingCharge ?? 0);

  /**
   * The schema validates `items` (the cart lives in a store, not in the form), so the
   * form's copy has to be kept current. Without this the hidden field stayed `""`,
   * zod rejected the submit with "Your cart is empty", and because that message is not
   * attached to any rendered field the button appeared to do nothing at all.
   */
  useEffect(() => {
    setValue(
      "items",
      items.map((i) => ({
        productId: i.productId,
        size: i.size,
        color: i.color,
        quantity: i.quantity,
      })),
      { shouldValidate: false },
    );
  }, [items, setValue]);

  /* Server-computed totals — the browser never prices the cart itself. */
  useEffect(() => {
    if (!items.length) return;
    let cancelled = false;
    setQuoteLoading(true);
    fetch("/api/checkout/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: items.map((i) => ({
          productId: i.productId,
          size: i.size,
          color: i.color,
          quantity: i.quantity,
        })),
        district,
      }),
    })
      .then((res) => res.json())
      .then((json: { ok: boolean; data?: Quote; error?: string }) => {
        if (cancelled) return;
        if (json.ok && json.data) setQuote(json.data);
      })
      .catch(() => {
        if (!cancelled) toast.error("Could not calculate totals. Please refresh.");
      })
      .finally(() => {
        if (!cancelled) setQuoteLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [items, district]);

  async function applyCoupon() {
    if (!coupon.trim()) return;
    setCouponLoading(true);
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: coupon,
          items: items.map((i) => ({
            productId: i.productId,
            size: i.size,
            color: i.color,
            quantity: i.quantity,
          })),
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        data?: { valid: boolean; discount: number; message: string };
        error?: string;
      };
      if (!json.ok || !json.data) throw new Error(json.error ?? "Could not validate coupon.");
      if (!json.data.valid) {
        setCouponApplied(null);
        toast.error(json.data.message);
        return;
      }
      setCouponApplied({ code: coupon.trim().toUpperCase(), discount: json.data.discount });
      toast.success(json.data.message);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not validate coupon.");
    } finally {
      setCouponLoading(false);
    }
  }

  async function onSubmit(values: FormValues) {
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          items: items.map((i) => ({
            productId: i.productId,
            size: i.size,
            color: i.color,
            quantity: i.quantity,
          })),
          couponCode: couponApplied?.code ?? "",
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        data?: { orderNumber: string; trackingCode: string; orderId: string };
        error?: string;
        fieldErrors?: Record<string, string>;
      };
      if (!json.ok || !json.data) throw new Error(json.error ?? "Could not place your order.");

      /*
       * Only the card method goes to the gateway. bKash / Nagad / bank are MANUAL payments — the
       * shopper has already sent the money and typed the reference, so the order is complete: it
       * belongs on the confirmation page, not on SSLCommerz. This branch used to send every
       * non-COD method to the hosted checkout, so a bank-transfer order landed on the card page.
       */
      if (values.paymentMethod === "card") {
        const payRes = await fetch("/api/payments/sslcommerz/initiate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId: json.data.orderId }),
        });
        const payJson = (await payRes.json()) as { ok: boolean; data?: { gatewayUrl: string }; error?: string };
        if (!payJson.ok || !payJson.data) {
          throw new Error(payJson.error ?? "Could not start the online payment.");
        }
        clear();
        window.location.href = payJson.data.gatewayUrl;
        return;
      }

      clear();
      router.push(`/order-confirmation?order=${encodeURIComponent(json.data.orderNumber)}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not place your order.");
    } finally {
      setSubmitting(false);
    }
  }

  const discount = couponApplied?.discount ?? 0;
  const subtotal = quote?.subtotal ?? 0;
  const shipping = quote?.shippingCharge ?? 0;
  const total = Math.max(0, subtotal - discount) + shipping;

  /**
   * A submit can fail on a key that renders no inline message (the cart array today,
   * anything added to the schema later). Rather than leaving the shopper staring at a
   * dead button, the form says out loud that something is wrong.
   */
  const formHasUnshownError = Object.keys(errors).length > 0 && Object.keys(errors).every((key) => key === "items");

  if (!items.length) {
    return (
      <div className="border border-dashed border-line py-20 text-center">
        <h2 className="font-serif text-2xl">Your bag is empty</h2>
        <p className="mt-2 text-sm text-muted">Add something you love before checking out.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-10 lg:grid-cols-[1fr_400px]">
      <div className="space-y-8">
        {/* Contact */}
        <section>
          <h2 className="mb-4 font-serif text-xl">Contact details</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" htmlFor="name" error={errors.customer?.name?.message}>
              <input id="name" className={inputClass} autoComplete="name" {...register("customer.name")} aria-describedby={errors.customer?.name ? "name-error" : undefined} aria-invalid={errors.customer?.name ? "true" : undefined} />
            </Field>
            <Field label="Phone number" htmlFor="phone" error={errors.customer?.phone?.message} hint="We will call to confirm your order.">
              <input id="phone" className={inputClass} inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" {...register("customer.phone")} aria-describedby={errors.customer?.phone ? "phone-error" : undefined} aria-invalid={errors.customer?.phone ? "true" : undefined} />
            </Field>
            <Field label="Email (optional)" htmlFor="email" error={errors.customer?.email?.message} className="sm:col-span-2">
              <input id="email" type="email" className={inputClass} autoComplete="email" {...register("customer.email")} aria-describedby={errors.customer?.email ? "email-error" : undefined} aria-invalid={errors.customer?.email ? "true" : undefined} />
            </Field>
          </div>
        </section>

        {/* Address */}
        <section>
          <h2 className="mb-4 font-serif text-xl">Delivery address</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="District" htmlFor="district" error={errors.shippingAddress?.district?.message}>
              <select id="district" className={inputClass} {...register("shippingAddress.district")} aria-describedby={errors.shippingAddress?.district ? "district-error" : undefined} aria-invalid={errors.shippingAddress?.district ? "true" : undefined}>
                {BD_DISTRICTS.map((districtOption) => (
                  <option key={districtOption} value={districtOption}>
                    {districtOption}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="City / Area" htmlFor="city" error={errors.shippingAddress?.city?.message}>
              <input id="city" className={inputClass} placeholder="e.g. Dhanmondi" {...register("shippingAddress.city")} aria-describedby={errors.shippingAddress?.city ? "city-error" : undefined} aria-invalid={errors.shippingAddress?.city ? "true" : undefined} />
            </Field>
            <Field label="Area / Thana (optional)" htmlFor="area" className="sm:col-span-2">
              <input id="area" className={inputClass} placeholder="e.g. Road 12, Block C" {...register("shippingAddress.area")} />
            </Field>
            <Field label="Full address" htmlFor="address" error={errors.shippingAddress?.address?.message} className="sm:col-span-2">
              <textarea id="address" rows={3} className={inputClass} placeholder="House / flat, road, landmark" {...register("shippingAddress.address")} aria-describedby={errors.shippingAddress?.address ? "address-error" : undefined} aria-invalid={errors.shippingAddress?.address ? "true" : undefined} />
            </Field>
            <Field label="Delivery notes (optional)" htmlFor="note" className="sm:col-span-2">
              <input id="note" className={inputClass} placeholder="Call before delivery, gift wrap, etc." {...register("shippingAddress.note")} />
            </Field>
          </div>
        </section>

        {/* Payment */}
        <section>
          <h2 className="mb-4 font-serif text-xl">Payment method</h2>
          {/*
            Four options, but the last one is a grouped block that holds two radio choices
            (card + bank transfer), so the grid still reads as a tidy 2 × 2.
          */}
          <div className="grid items-start gap-2.5 sm:grid-cols-2">
            {/* Cash on Delivery — always first. */}
            {codEnabled ? (
            <label
              className={cn(
                "flex cursor-pointer items-start gap-3 border p-4 transition-colors",
                watch("paymentMethod") === "cod" ? "border-ink bg-white/60" : "border-line hover:border-ink/40",
              )}
            >
              <input type="radio" value="cod" {...register("paymentMethod")} className="mt-1 accent-[#5b4030]" />
              <span className="min-w-0">
                <span className="flex items-center gap-2">
                  <Banknote size={15} strokeWidth={1.7} className="text-brown" />
                  <span className="text-[13px] font-medium">Cash on Delivery</span>
                </span>
                <span className="mt-1 block text-[11.5px] leading-relaxed text-muted">
                  Pay the rider in cash when the parcel reaches you.
                </span>
              </span>
            </label>
            ) : null}

            {/* bKash — only when the owner has it switched on with a number. */}
            {showBkash ? (
            <label
              className={cn(
                "flex cursor-pointer items-start gap-3 border p-4 transition-colors",
                method === "bkash" ? "border-ink bg-white/60" : "border-line hover:border-ink/40",
                !bkashReady && "cursor-not-allowed opacity-60",
              )}
            >
              <input
                type="radio"
                value="bkash"
                disabled={!bkashReady}
                {...register("paymentMethod")}
                className="mt-1 accent-[#5b4030]"
              />
              <span className="min-w-0">
                <span className="inline-flex h-8 w-fit items-center justify-center border border-line/70 bg-white px-2.5">
                  <BkashLogo height={20} src={bkashLogoSrc} />
                </span>
                <span className="mt-2 block text-[11.5px] leading-relaxed text-muted">
                  Send the money, then enter the TrxID below.
                </span>
              </span>
            </label>
            ) : null}

            {/* Nagad — same rule: switched off means hidden. */}
            {showNagad ? (
            <label
              className={cn(
                "flex cursor-pointer items-start gap-3 border p-4 transition-colors",
                method === "nagad" ? "border-ink bg-white/60" : "border-line hover:border-ink/40",
                !nagadReady && "cursor-not-allowed opacity-60",
              )}
            >
              <input
                type="radio"
                value="nagad"
                disabled={!nagadReady}
                {...register("paymentMethod")}
                className="mt-1 accent-[#5b4030]"
              />
              <span className="min-w-0">
                <span className="inline-flex h-8 w-fit items-center justify-center border border-line/70 bg-white px-2.5">
                  <NagadLogo height={20} src={nagadLogoSrc} />
                </span>
                <span className="mt-2 block text-[11.5px] leading-relaxed text-muted">
                  Send the money, then enter the TrxID below.
                </span>
              </span>
            </label>
            ) : null}

            {showBank ? (
              <label
                className={cn(
                  "flex cursor-pointer items-start gap-3 border p-4 transition-colors",
                  method === "bank" ? "border-ink bg-white/60" : "border-line hover:border-ink/40",
                )}
              >
                <input
                  type="radio"
                  value="bank"
                  {...register("paymentMethod")}
                  className="mt-1 accent-[#5b4030]"
                />
                <span className="min-w-0">
                  <span className="inline-flex h-8 items-center justify-center border border-line/70 bg-white px-3">
                    <BankLogo height={16} src={bankLogoSrc} />
                  </span>
                  <span className="mt-2 block text-[11.5px] leading-relaxed text-muted">
                    Transfer to our bank account, then enter the reference.
                  </span>
                </span>
              </label>
            ) : null}

            {/*
              Card closes the grid. When the row above it is odd (one wallet left over, or wallet +
              bank), it spans both columns instead of leaving a hole beside it; otherwise it is a
              normal tile. Off = a slim footnote, live = a real choice.
            */}
            <label
              className={cn(
                "flex gap-3 border transition-colors",
                onlinePaymentEnabled
                  ? "cursor-pointer items-start p-4 hover:border-ink/40"
                  : "cursor-not-allowed items-center px-4 py-3 opacity-70",
                method === "card" ? "border-ink bg-white/60" : "border-line",
                cardSpansRow && "sm:col-span-2",
              )}
            >
              <input
                type="radio"
                value="card"
                disabled={!onlinePaymentEnabled}
                {...register("paymentMethod")}
                className={onlinePaymentEnabled ? "mt-1 accent-[#5b4030]" : "accent-[#5b4030]"}
              />
              <span className="inline-flex h-8 shrink-0 items-center justify-center border border-line/70 bg-white px-3">
                <CardNetworksLogo logos={logos} height={13} />
              </span>
              {onlinePaymentEnabled ? (
                <span className={cn("min-w-0", cardSpansRow && "sm:flex sm:items-baseline sm:gap-2")}>
                  <span className="text-[13px] font-medium">Card</span>
                  <span className="mt-1 block text-[11.5px] leading-relaxed text-muted sm:mt-0">
                    Pay through the gateway — card details never touch our site.
                  </span>
                </span>
              ) : (
                <span className="min-w-0 text-[11.5px] leading-relaxed text-muted">
                  <span className="font-medium text-ink">Card</span> — {cardFooterNote}
                </span>
              )}
            </label>

          </div>

          {noMethods ? (
            <p role="alert" className="mt-3 border border-amber-300 bg-amber-50 px-3 py-2 text-[11.5px] text-amber-900">
              No payment method is switched on right now. Please write to us on WhatsApp and we will
              take your order from there.
            </p>
          ) : null}
          {onlinePaymentEnabled && onlinePaymentTestMode ? (
            <p className="mt-3 inline-block border border-amber-300 bg-amber-50 px-2 py-1 text-[10.5px] font-medium uppercase tracking-[0.1em] text-amber-800">
              Test mode — no real money moves
            </p>
          ) : null}
          {paymentNotice ? (
            <p className="mt-3 border-l-2 border-brown bg-white/60 px-3 py-2 text-[11.5px] text-ink-soft">
              {paymentNotice}
            </p>
          ) : null}
          {/* Manual payment: where to send the money, and the field for the transaction id. */}
          {wallet && method !== "cod" ? (
            <div className="mt-3 border border-line bg-[#faf8f4] p-4">
              <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted">
                Send {formatBDT(payable)} to
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-2">
                <p className="font-serif text-2xl tracking-wide">{wallet.number}</p>
                <p className="text-[11.5px] text-muted">
                  {method === "bkash" ? "bKash" : "Nagad"} · {wallet.accountType || "Personal"} account
                </p>
              </div>
              <ol className="mt-3 space-y-1 text-[11.5px] leading-relaxed text-ink-soft">
                <li>1. Open {method === "bkash" ? "bKash" : "Nagad"} and choose <strong>Send Money</strong>.</li>
                <li>2. Send <strong>{formatBDT(payable)}</strong> to the number above.</li>
                <li>3. Copy the <strong>TrxID</strong> from the confirmation SMS and paste it below.</li>
              </ol>
              {wallet.instructions ? (
                <p className="mt-2 border-l-2 border-brown/40 pl-2 text-[11.5px] text-muted">{wallet.instructions}</p>
              ) : null}
              <Field
                label="Transaction ID (TrxID) *"
                htmlFor="paymentRef"
                error={errors.paymentRef?.message}
                className="mt-3"
              >
                <input
                  id="paymentRef"
                  className={inputClass}
                  placeholder="e.g. 8N7A2K4LQ1"
                  {...register("paymentRef")}
                />
              </Field>
            </div>
          ) : null}

          {method === "bank" && bank ? (
            <div className="mt-3 border border-line bg-[#faf8f4] p-4">
              <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted">
                Transfer {formatBDT(payable)} to
              </p>
              {!bank.accountNumber ? (
                <p className="mt-2 text-[11.5px] leading-relaxed text-ink-soft">
                  Our bank account details are being confirmed. Order now and we will send them to you
                  on WhatsApp straight away — or pay with bKash / Nagad above.
                </p>
              ) : null}
              <dl className="mt-2 grid gap-1 text-[12px] sm:grid-cols-2">
                {[
                  ["Bank", bank.bankName],
                  ["Account name", bank.accountName],
                  ["Account number", bank.accountNumber],
                  ["Branch", bank.branch],
                  ["Routing number", bank.routingNumber],
                ]
                  .filter(([, value]) => Boolean(value))
                  .map(([label, value]) => (
                    <div key={label} className="flex gap-2">
                      <dt className="text-muted">{label}:</dt>
                      <dd className="font-medium text-ink">{value}</dd>
                    </div>
                  ))}
              </dl>
              <p className="mt-2 text-[11.5px] leading-relaxed text-ink-soft">
                Use your order number as the transfer reference, then paste the bank reference below.
              </p>
              {bank.instructions ? (
                <p className="mt-1 text-[11.5px] text-muted">{bank.instructions}</p>
              ) : null}
              <Field label="Transfer reference *" htmlFor="paymentRef" error={errors.paymentRef?.message} className="mt-3">
                <input id="paymentRef" className={inputClass} placeholder="e.g. FT2601ABCD12" {...register("paymentRef")} />
              </Field>
            </div>
          ) : null}

          <input type="hidden" {...register("items")} />
          {errors.items ? (
            <p role="alert" className="mt-2 text-[11px] text-red-700">
              {errors.items.message ?? "Your bag is empty — add a piece before checking out."}
            </p>
          ) : null}
        </section>
      </div>

      {/* Summary */}
      <aside className="h-fit border border-line bg-white/60 p-6 lg:sticky lg:top-28">
        <h2 className="font-serif text-xl">Order summary</h2>

        <ul className="mt-5 max-h-72 space-y-3 overflow-y-auto pr-1">
          {(quote?.lines ?? (items.map((i): QuoteLine => ({
            productId: i.productId, name: i.name, image: i.image, size: i.size,
            color: i.color, price: i.price, quantity: i.quantity, lineTotal: i.price * i.quantity,
          }))) as QuoteLine[]).map((line, index) => (
            <li key={`${line.productId}-${index}`} className="flex gap-3">
              <div className="relative h-16 w-14 shrink-0 overflow-hidden bg-beige">
                {line.image ? <Image src={line.image} alt="" fill sizes="56px" className="object-cover" /> : null}
              </div>
              <div className="flex-1 text-[12.5px]">
                <p className="font-medium leading-snug">{line.name}</p>
                <p className="text-[11px] text-muted">
                  {[line.size, line.color].filter(Boolean).join(" · ")} × {line.quantity}
                </p>
                {line.issue ? <p className="text-[11px] text-red-700">{line.issue}</p> : null}
              </div>
              <span className="text-[12.5px]">{formatBDT(line.lineTotal)}</span>
            </li>
          ))}
        </ul>

        {/* Coupon */}
        <div className="mt-5 border-t border-line pt-4">
          <label htmlFor="coupon" className="mb-1.5 flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-muted">
            <Tag size={12} /> Coupon code
          </label>
          <div className="flex gap-2">
            <input
              id="coupon"
              value={coupon}
              onChange={(e) => setCoupon(e.target.value.toUpperCase())}
              placeholder="WINTER15"
              className="w-full border border-line bg-white px-3 py-2 text-xs uppercase outline-none focus:border-brown"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={applyCoupon}
              disabled={couponLoading}
              className="shrink-0"
            >
              {couponLoading ? <Loader2 size={13} className="animate-spin" /> : "Apply"}
            </Button>
          </div>
          {couponApplied ? (
            <p className="mt-2 flex items-center justify-between text-[11.5px] text-emerald-700">
              <span>{couponApplied.code} applied</span>
              <button type="button" onClick={() => { setCouponApplied(null); setCoupon(""); }} className="text-muted underline">
                remove
              </button>
            </p>
          ) : null}
        </div>

        <dl className="mt-5 space-y-2.5 border-t border-line pt-4 text-[13px]">
          <div className="flex justify-between">
            <dt className="text-muted">Subtotal</dt>
            <dd>{formatBDT(subtotal)}</dd>
          </div>
          {discount > 0 ? (
            <div className="flex justify-between text-emerald-700">
              <dt>Discount</dt>
              <dd>−{formatBDT(discount)}</dd>
            </div>
          ) : null}
          <div className="flex justify-between">
            <dt className="text-muted">Delivery</dt>
            <dd>{quoteLoading ? "…" : shipping === 0 ? "Free" : formatBDT(shipping)}</dd>
          </div>
          <div className="flex items-start gap-1.5 pt-1 text-[10.5px] text-muted">
            <Truck size={12} className="mt-0.5 shrink-0" />
            {quote?.estimatedDelivery ?? "Inside Dhaka 1–2 days · Outside Dhaka 3–5 days"}
          </div>
        </dl>

        <div className="mt-4 flex items-baseline justify-between border-t border-ink/20 pt-4">
          <span className="text-[11px] uppercase tracking-[0.16em]">Total</span>
          <span className="text-xl font-medium">{formatBDT(total)}</span>
        </div>

        {formHasUnshownError ? (
          <p role="alert" className="mt-4 border-l-2 border-red-700 bg-red-50 px-3 py-2 text-[11.5px] text-red-800">
            Please check your details — {Object.keys(errors).filter((key) => key !== "items").length
              ? "some fields need attention"
              : "your bag could not be validated"}
            .
          </p>
        ) : null}
        <Button type="submit" disabled={submitting || quoteLoading} className="mt-6 w-full">
          {submitting ? (
            <>
              <Loader2 size={15} className="animate-spin" /> Placing order…
            </>
          ) : (
            method === "cod"
              ? "Place Order — Cash on Delivery"
              : method === "bkash"
                ? "I have paid — Place Order"
                : method === "nagad"
                  ? "I have paid — Place Order"
                  : method === "bank"
                    ? "I have transferred — Place Order"
                    : "Pay by card — Place Order"
          )}
        </Button>
        <p className="mt-3 text-center text-[10.5px] leading-relaxed text-muted">
          By placing this order you agree to our Terms & Conditions and Return Policy.
        </p>
      </aside>
    </form>
  );
}
