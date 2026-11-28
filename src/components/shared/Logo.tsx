import Link from "next/link";
import { cn } from "@/lib/utils";

/** Brand wordmark rebuilt in SVG/CSS so no external asset is required. */
export function Logo({
  className,
  variant = "dark",
  compact = false,
}: {
  className?: string;
  variant?: "dark" | "light";
  compact?: boolean;
}) {
  const color = variant === "light" ? "#f4efe7" : "#1c1917";
  return (
    <Link href="/" aria-label="SNIGDHO FASHION — Home" className={cn("group inline-flex flex-col items-center", className)}>
      <svg
        width={compact ? 20 : 26}
        height={compact ? 20 : 26}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden
        className="mb-1 transition-transform duration-500 group-hover:-translate-y-0.5"
      >
        <path
          d="M16 4c0 4-3 6-6 7 3 1 6 3 6 7 0-4 3-6 6-7-3-1-6-3-6-7Z"
          stroke={color}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path d="M16 18v10" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
        <path d="M16 24c-2.6 0-4.6-1.6-5.4-3.8M16 27c2.2 0 4-1.2 5-2.9" stroke={color} strokeWidth="1.1" strokeLinecap="round" />
      </svg>
      <span
        className={cn(
          "font-serif leading-none",
          compact ? "text-[17px] tracking-[0.16em]" : "text-[22px] tracking-[0.18em]",
        )}
        style={{ color }}
      >
        SNIGDHO
      </span>
      <span className="mt-1 flex w-full items-center gap-1.5" aria-hidden>
        <span className="h-px flex-1" style={{ background: `${color}55` }} />
        <span
          className="text-[7.5px] font-medium uppercase tracking-[0.34em]"
          style={{ color: `${color}bb` }}
        >
          Fashion
        </span>
        <span className="h-px flex-1" style={{ background: `${color}55` }} />
      </span>
    </Link>
  );
}
