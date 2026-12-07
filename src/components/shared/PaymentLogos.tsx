/**
 * Payment brand marks.
 *
 * The **real** brand vectors ship with the site and are the default for every method:
 *
 *   /payments/bkash.svg      — bKash wordmark + origami bird (official artwork)
 *   /payments/nagad.svg      — Nagad circular mark + নগদ wordmark (official artwork)
 *   /payments/visa.svg       — Visa wordmark (Visa Inc.)
 *   /payments/mastercard.svg — Mastercard interlocking circles (2019 mark)
 *
 * The owner can replace any of them without a redeploy: Admin → Settings → Payments → Brand
 * logos stores a URL (uploaded file or an external link) in `settings.payments.logos`. An empty
 * value means "use the official artwork", so a reset is just clearing the field.
 *
 * `height` is the only layout knob — the width follows the brand's own aspect ratio so nothing
 * gets squashed.
 */

import { Banknote } from "lucide-react";

export type PaymentLogos = {
  bkash?: string;
  nagad?: string;
  visa?: string;
  mastercard?: string;
  bank?: string;
};

export const DEFAULT_PAYMENT_LOGOS = {
  bkash: "/payments/bkash.svg",
  nagad: "/payments/nagad.svg",
  visa: "/payments/visa.svg",
  mastercard: "/payments/mastercard.svg",
  bank: "",
} as const;

export type PaymentMethodKey = keyof typeof DEFAULT_PAYMENT_LOGOS;

/** The URL to render for a method: the owner's override if set, otherwise the official file. */
export function paymentLogoSrc(logos: PaymentLogos | null | undefined, method: PaymentMethodKey): string {
  const custom = logos?.[method];
  return custom && custom.trim() ? custom.trim() : DEFAULT_PAYMENT_LOGOS[method];
}

type MarkProps = { className?: string; height?: number; src?: string };

function BrandMark({ file, height, label, className = "" }: { file: string; height: number; label: string; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={file}
      alt={label}
      height={height}
      style={{ height, width: "auto" }}
      className={`block max-w-none select-none ${className}`}
      draggable={false}
    />
  );
}

/** bKash — magenta wordmark with the origami bird. */
export function BkashLogo({ className, height = 20, src }: MarkProps) {
  return <BrandMark file={src || DEFAULT_PAYMENT_LOGOS.bkash} height={height} label="bKash" className={className} />;
}

/** Nagad — red/orange circular mark with the নগদ wordmark. */
export function NagadLogo({ className, height = 20, src }: MarkProps) {
  return <BrandMark file={src || DEFAULT_PAYMENT_LOGOS.nagad} height={height} label="Nagad" className={className} />;
}

/** Visa — the blue wordmark. */
export function VisaLogo({ className, height = 20, src }: MarkProps) {
  return <BrandMark file={src || DEFAULT_PAYMENT_LOGOS.visa} height={height} label="Visa" className={className} />;
}

/** Mastercard — the two interlocking circles. */
export function MastercardLogo({ className, height = 20, src }: MarkProps) {
  return <BrandMark file={src || DEFAULT_PAYMENT_LOGOS.mastercard} height={height} label="Mastercard" className={className} />;
}

/**
 * Bank transfer — deliberately NOT a specific bank's mark: the shop has not said which bank it
 * uses, so borrowing one bank's logo would mislead the shopper. Admins can upload their own bank's
 * logo in Settings → Payments if they want one.
 */
export function BankLogo({ className = "", height = 20, src }: MarkProps) {
  if (src && src.trim()) {
    return <BrandMark file={src} height={height} label="Bank transfer" className={className} />;
  }
  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      <svg viewBox="0 0 34 24" height={height} role="img" aria-label="Bank transfer">
        <path d="M17 2 32 9.4H2L17 2Z" fill="#1c1917" />
        <g fill="#1c1917">
          <rect x="5.5" y="11.4" width="2.6" height="8" />
          <rect x="11.5" y="11.4" width="2.6" height="8" />
          <rect x="17.5" y="11.4" width="2.6" height="8" />
          <rect x="23.5" y="11.4" width="2.6" height="8" />
        </g>
        <rect x="2" y="21" width="30" height="2.6" fill="#1c1917" />
      </svg>
    </span>
  );
}

/**
 * A white plate behind a wordmark, so a brand colour never fights the ivory background.
 * Used in the footer row, the checkout cards and the admin previews.
 */
export function PaymentLogoPlate({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center justify-center border border-line/70 bg-white px-2 py-1 ${className ?? ""}`}
    >
      {children}
    </span>
  );
}

/**
 * Visa + Mastercard as one lockup inside a single plate. The card method accepts both networks,
 * so they read as one option instead of two competing badges.
 */
export function CardNetworksLogo({
  logos,
  height = 15,
  className,
  bankSrc,
  bankHeight,
}: {
  logos?: PaymentLogos | null;
  height?: number;
  className?: string;
  /**
   * Pass a (possibly empty) bank mark to render the third slot. The checkout's card block and the
   * footer both show all three together — Visa · Mastercard · bank — because that reads as one
   * question to the shopper: "can I pay from my bank account?".
   */
  bankSrc?: string;
  bankHeight?: number;
}) {
  return (
    <span className={`inline-flex items-center gap-2 ${className ?? ""}`}>
      <VisaLogo height={height} src={paymentLogoSrc(logos, "visa")} />
      <span aria-hidden className="h-4 w-px bg-line" />
      <MastercardLogo height={height + 3} src={paymentLogoSrc(logos, "mastercard")} />
      {bankSrc !== undefined ? (
        <>
          <span aria-hidden className="h-4 w-px bg-line" />
          <BankLogo height={bankHeight ?? height + 1} src={bankSrc} />
        </>
      ) : null}
    </span>
  );
}

/** Cash on Delivery — the banknote glyph used next to its label. */
export function CodGlyph({ size = 12 }: { size?: number }) {
  return <Banknote size={size} strokeWidth={1.6} aria-hidden />;
}
