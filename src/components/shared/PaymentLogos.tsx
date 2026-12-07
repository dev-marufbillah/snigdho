/**
 * Payment brand marks.
 *
 * These are the **real** brand vectors, not redrawn approximations:
 *
 *   public/payments/bkash.svg      — bKash wordmark + origami bird (official artwork, ব ikash)
 *   public/payments/nagad.svg      — Nagad circular mark + নগদ wordmark (official artwork)
 *   public/payments/visa.svg       — Visa wordmark (Visa Inc., current mark)
 *   public/payments/mastercard.svg — Mastercard interlocking circles (2019 mark)
 *
 * They are served from /public as plain files: no external CDN, works offline, and the browser
 * caches them everywhere (footer, checkout cards, admin settings). `height` is the only knob —
 * the width follows the brand's own aspect ratio so nothing gets squashed.
 *
 * The bank mark stays a neutral glyph: no specific bank is implied, so inventing a bank's logo
 * would be wrong.
 */

type MarkProps = { className?: string; height?: number };

function BrandMark({ file, height, label, className = "" }: { file: string; height: number; label: string; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/payments/${file}`}
      alt={label}
      height={height}
      style={{ height, width: "auto" }}
      className={`block max-w-none select-none ${className}`}
      draggable={false}
    />
  );
}

/** bKash — magenta wordmark with the origami bird. */
export function BkashLogo({ className, height = 20 }: MarkProps) {
  return <BrandMark file="bkash.svg" height={height} label="bKash" className={className} />;
}

/** Nagad — red/orange circular mark with the নগদ wordmark. */
export function NagadLogo({ className, height = 20 }: MarkProps) {
  return <BrandMark file="nagad.svg" height={height} label="Nagad" className={className} />;
}

/** Visa — the blue wordmark. */
export function VisaLogo({ className, height = 20 }: MarkProps) {
  return <BrandMark file="visa.svg" height={height} label="Visa" className={className} />;
}

/** Mastercard — the two interlocking circles. */
export function MastercardLogo({ className, height = 20 }: MarkProps) {
  return <BrandMark file="mastercard.svg" height={height} label="Mastercard" className={className} />;
}

/** Neutral bank-transfer glyph — deliberately not any specific bank's mark. */
export function BankLogo({ className = "", height = 20 }: MarkProps) {
  return (
    <svg viewBox="0 0 34 24" height={height} className={className} role="img" aria-label="Bank transfer">
      <path d="M17 2 32 9.4H2L17 2Z" fill="#1c1917" />
      <g fill="#1c1917">
        <rect x="5.5" y="11.4" width="2.6" height="8" />
        <rect x="11.5" y="11.4" width="2.6" height="8" />
        <rect x="17.5" y="11.4" width="2.6" height="8" />
        <rect x="23.5" y="11.4" width="2.6" height="8" />
      </g>
      <rect x="2" y="21" width="30" height="2.6" fill="#1c1917" />
    </svg>
  );
}

/**
 * A white plate behind a wordmark, so a brand colour never fights the ivory background.
 * Used in the footer row and on the checkout cards.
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
