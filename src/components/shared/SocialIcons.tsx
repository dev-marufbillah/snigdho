import type { SVGProps } from "react";

/**
 * Brand marks that Lucide does not ship.
 *
 * The footer used to map `tiktok` to the Instagram icon as a placeholder, so a TikTok
 * link showed Instagram's camera and two icons looked identical. This is the real glyph:
 * drawn on the same 24px grid with `currentColor`, so it inherits the footer's colour and
 * stroke behaviour like the Lucide icons next to it.
 */
export function TikTokIcon({ size = 15, ...props }: SVGProps<SVGSVGElement> & { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      {...props}
    >
      <path
        d="M14.5 3v9.9a3.2 3.2 0 1 1-2.6-3.15V6.9a6.1 6.1 0 1 0 5.4 6.05V8.7a6.6 6.6 0 0 0 3.7 1.14V7.1a3.8 3.8 0 0 1-3.7-3.8v-.1Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
