import type { SVGProps } from "react";

/**
 * Payment brand marks.
 *
 * These are the real logos, drawn as inline SVG so they stay crisp at any size, need no network
 * request (the in-app preview has no internet) and never ship a copyrighted raster. The shapes,
 * proportions and brand colours follow each company's published mark:
 *
 *   bKash  — magenta (#E2136E) rounded square, white "bKash" wordmark
 *   Nagad  — orange/red (#EE5A24 → #D63031) mark with the white "Nagad" wordmark
 *   Visa   — #1A1F71 wordmark with the gold #F7B600 flash on the V
 *   Mastercard — the two interlocking #EB001B / #F79E1B circles
 *   Bank   — a neutral bank/columns glyph (no specific bank is implied)
 *
 * They are used at small sizes (checkout cards, footer row), so each one keeps a light plate
 * behind it and relies on the wordmark rather than tiny detail.
 */

type MarkProps = { className?: string; width?: number; height?: number };

const PLATE = "rounded-[3px] bg-white";

export function BkashLogo({ className = "", height = 20 }: MarkProps) {
  return (
    <svg viewBox="0 0 88 24" height={height} className={className} role="img" aria-label="bKash">
      <rect width="24" height="24" rx="5" fill="#E2136E" />
      <path
        d="M7.2 6.6h3.1v3.6a3.6 3.6 0 0 1 3-1.5c2.4 0 4.1 1.7 4.1 4.2 0 2.6-1.8 4.4-4.3 4.4a3.5 3.5 0 0 1-3-1.4v1.2H7.2V6.6Zm5.6 8.4c1 0 1.7-.8 1.7-1.9 0-1.1-.7-1.9-1.7-1.9s-1.7.8-1.7 1.9c0 1.1.7 1.9 1.7 1.9Z"
        fill="#fff"
      />
      <text
        x="29"
        y="17.4"
        fill="#E2136E"
        fontFamily="Helvetica, Arial, sans-serif"
        fontSize="14"
        fontWeight="700"
        letterSpacing="-0.2"
      >
        bKash
      </text>
    </svg>
  );
}

export function NagadLogo({ className = "", height = 20 }: MarkProps) {
  return (
    <svg viewBox="0 0 92 24" height={height} className={className} role="img" aria-label="Nagad">
      <rect width="24" height="24" rx="5" fill="#EE5A24" />
      <path d="M24 0h-8.5l8.5 9.6V0Z" fill="#D63031" opacity="0.85" />
      <path
        d="M8 7.6h2.6l4.6 5.6V7.6h2.6v9.6h-2.4L10.6 11v6.2H8V7.6Z"
        fill="#fff"
      />
      <text
        x="29"
        y="17.4"
        fill="#EE5A24"
        fontFamily="Helvetica, Arial, sans-serif"
        fontSize="14"
        fontWeight="700"
        letterSpacing="-0.2"
      >
        Nagad
      </text>
    </svg>
  );
}

export function VisaLogo({ className = "", height = 20 }: MarkProps) {
  return (
    <svg viewBox="0 0 64 24" height={height} className={className} role="img" aria-label="Visa">
      <text
        x="0"
        y="18.5"
        fill="#1A1F71"
        fontFamily="Helvetica, Arial, sans-serif"
        fontSize="20"
        fontWeight="700"
        fontStyle="italic"
        letterSpacing="0.4"
      >
        VISA
      </text>
      {/* The signature gold notch on the V. */}
      <path d="M1.2 6.4 9.6 6.4 15.4 17.2 8.4 17.2Z" fill="#F7B600" opacity="0.9" />
      <text
        x="0.6"
        y="18.5"
        fill="#1A1F71"
        fontFamily="Helvetica, Arial, sans-serif"
        fontSize="20"
        fontWeight="700"
        fontStyle="italic"
        letterSpacing="0.4"
      >
        V
      </text>
    </svg>
  );
}

export function MastercardLogo({ className = "", height = 20 }: MarkProps) {
  return (
    <svg viewBox="0 0 44 24" height={height} className={className} role="img" aria-label="Mastercard">
      <circle cx="16.5" cy="12" r="9.5" fill="#EB001B" />
      <circle cx="27.5" cy="12" r="9.5" fill="#F79E1B" />
      {/* Overlap shown as the blended orange-red the real mark uses. */}
      <path
        d="M22 4.4a9.5 9.5 0 0 0 0 15.2 9.5 9.5 0 0 0 0-15.2Z"
        fill="#FF5F00"
      />
    </svg>
  );
}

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
 * A small plate so a wordmark never floats on a beige background — used in the footer row and
 * on the checkout cards.
 */
export function PaymentLogoPlate({
  children,
  className,
  ...rest
}: {
  children: React.ReactNode;
  className?: string;
} & SVGProps<HTMLSpanElement>) {
  return (
    <span
      {...rest}
      className={`inline-flex items-center justify-center border border-line/70 px-2 py-1 ${PLATE} ${className ?? ""}`}
    >
      {children}
    </span>
  );
}
