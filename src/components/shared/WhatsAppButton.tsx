"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

/**
 * Floating WhatsApp button.
 *
 * One tap opens WhatsApp with the shop's number pre-filled, so a shopper can ask a sizing or
 * delivery question without leaving the page. The number comes from Admin → Settings, so the
 * owner never touches code to change it.
 *
 * Deliberate details:
 * - Bangla digits in a phone number break `wa.me`, so the number is normalised to international
 *   digits only (Bengali ০-৯ converted, `+`, spaces, dashes and brackets stripped).
 * - `wa.me` is a universal link: it opens the app when installed and WhatsApp Web otherwise.
 * - Hidden on the admin panel (it mounts in the storefront layout only) and nudged up above the
 *   mobile bottom edge so it never covers footer links.
 */
export function WhatsAppButton({
  phone,
  number,
  message,
  enabled = true,
}: {
  phone?: string | null;
  /** Admin → Settings → WhatsApp number. Falls back to the store phone. */
  number?: string | null;
  message?: string | null;
  enabled?: boolean;
}) {
  const pathname = usePathname();
  const [ready, setReady] = useState(false);

  // Entrance after paint, so the button never competes with the hero animation.
  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), 600);
    return () => window.clearTimeout(timer);
  }, []);

  const digits = normaliseWhatsAppNumber(number) || normaliseWhatsAppNumber(phone);
  if (!enabled || !digits || pathname?.startsWith("/admin")) return null;

  const text = message?.trim() || "Assalamu alaikum Snigdho Fashion, amar ekta product somporke jante chai.";
  const href = `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className={[
        "group fixed bottom-5 right-5 z-[60] flex items-center gap-0 overflow-hidden rounded-full",
        "bg-[#25D366] text-white shadow-[0_10px_30px_-8px_rgba(37,211,102,0.65)]",
        "transition-[transform,box-shadow,background-color] duration-300",
        "hover:bg-[#1fbe5b] hover:shadow-[0_14px_38px_-8px_rgba(37,211,102,0.8)]",
        "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#25D366]",
        "sm:bottom-6 sm:right-6",
        ready ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0",
      ].join(" ")}
    >
      <span className="flex h-13 w-13 shrink-0 items-center justify-center sm:h-14 sm:w-14">
        <WhatsAppGlyph size={26} />
      </span>
      <span className="max-w-0 overflow-hidden whitespace-nowrap pr-0 text-[11px] font-medium uppercase tracking-[0.14em] transition-all duration-300 group-hover:max-w-[190px] group-hover:pr-5 group-focus-visible:max-w-[190px] group-focus-visible:pr-5">
        Chat on WhatsApp
      </span>
    </a>
  );
}

/** Bengali digits → ASCII, then keep only digits (wa.me wants `8801XXXXXXXXX`). */
export function normaliseWhatsAppNumber(raw?: string | null): string {
  if (!raw) return "";
  const bengali = "০১২৩৪৫৬৭৮৯";
  const ascii = raw.replace(/[০-৯]/g, (d) => String(bengali.indexOf(d)));
  const digits = ascii.replace(/\D/g, "");
  if (!digits) return "";
  // Local Bangladeshi numbers are pasted as 01XXXXXXXXX — wa.me needs the country code.
  if (digits.startsWith("880")) return digits;
  if (digits.startsWith("0") && digits.length === 11) return `88${digits}`;
  return digits;
}

/** The genuine WhatsApp mark, drawn on the same 24px grid as the rest of the icon set. */
export function WhatsAppGlyph({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.9-.95 1.08-.17.18-.35.2-.65.05-.3-.15-1.13-.42-2.15-1.33-.8-.71-1.33-1.59-1.48-1.89-.15-.3-.02-.46.13-.61.13-.13.3-.35.45-.53.15-.18.2-.3.3-.5.1-.2.05-.38-.02-.53-.08-.15-.68-1.63-.93-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.03 1-1.03 2.44s1.05 2.84 1.2 3.04c.15.2 2.06 3.28 5.02 4.47 2.46.99 2.96.79 3.5.74.54-.05 1.74-.71 1.98-1.4.25-.69.25-1.28.17-1.4-.07-.13-.27-.2-.57-.35Z" />
      <path d="M12.04 2C6.6 2 2.2 6.4 2.2 11.84c0 1.74.46 3.44 1.32 4.93L2 22l5.35-1.4a9.8 9.8 0 0 0 4.69 1.19h.01c5.43 0 9.84-4.4 9.84-9.84 0-2.63-1.02-5.1-2.88-6.96A9.77 9.77 0 0 0 12.04 2Zm0 18a8.2 8.2 0 0 1-4.16-1.14l-.3-.18-3.09.81.83-3.02-.19-.31a8.16 8.16 0 0 1-1.25-4.36c0-4.52 3.68-8.2 8.2-8.2 2.19 0 4.24.85 5.79 2.4a8.14 8.14 0 0 1 2.4 5.8c0 4.52-3.68 8.2-8.2 8.2Z" />
    </svg>
  );
}
