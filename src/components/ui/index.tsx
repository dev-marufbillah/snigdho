import Link from "next/link";
import { cn } from "@/lib/utils";
import type { ComponentProps, ReactNode } from "react";

/* ────────────────────────────── Button ────────────────────────────── */
type ButtonVariant = "primary" | "outline" | "ghost" | "light" | "danger";
type ButtonSize = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 font-medium transition-all duration-300 disabled:opacity-50 disabled:pointer-events-none select-none";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-brown-dark text-ivory hover:bg-ink rounded-full tracking-wide",
  outline:
    "border border-ink/25 text-ink hover:border-ink hover:bg-ink hover:text-ivory rounded-full tracking-wide",
  ghost: "text-ink hover:text-brown",
  light: "bg-ivory text-ink hover:bg-white rounded-full",
  danger: "bg-red-800 text-white hover:bg-red-900 rounded-md",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-9 px-4 text-xs",
  md: "h-11 px-6 text-sm",
  lg: "h-[52px] px-8 text-sm",
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ComponentProps<"button"> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <button className={cn(base, variants[variant], sizes[size], className)} {...props} />;
}

export function ButtonLink({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <Link className={cn(base, variants[variant], sizes[size], className)} {...props} />;
}

/* ────────────────────────────── Inputs ────────────────────────────── */
export const inputClass =
  "w-full border border-line bg-white/70 px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70 focus:border-brown focus:outline-none focus:ring-0 transition-colors rounded-none";

export const labelClass = "mb-1.5 block text-[11px] font-medium uppercase tracking-[0.14em] text-muted";

export function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("w-full", className)}>
      <label htmlFor={htmlFor} className={labelClass}>
        {label}
      </label>
      {children}
      {hint && !error ? (
        <p id={htmlFor ? `${htmlFor}-hint` : undefined} className="mt-1 text-[11px] text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={htmlFor ? `${htmlFor}-error` : undefined} role="alert" className="mt-1 text-[11px] text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/* ────────────────────────────── Badge ────────────────────────────── */
export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: "neutral" | "success" | "warning" | "danger" | "info" | "dark";
  className?: string;
}) {
  const tones: Record<string, string> = {
    neutral: "bg-beige text-ink-soft",
    success: "bg-emerald-50 text-emerald-800 border-emerald-200",
    warning: "bg-amber-50 text-amber-800 border-amber-200",
    danger: "bg-red-50 text-red-800 border-red-200",
    info: "bg-sky-50 text-sky-800 border-sky-200",
    dark: "bg-ink text-ivory",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 border border-transparent px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em]",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/* ────────────────────────────── Section heading ────────────────────────────── */
export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = "center",
  action,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  align?: "center" | "left";
  action?: ReactNode;
}) {
  return (
    /* Reveal on scroll (see ScrollMotion): the heading block lifts in as its section arrives. */
    <div
      data-reveal
      className={cn(
        "mb-10 flex flex-col gap-3 md:mb-12",
        align === "center" ? "items-center text-center" : "items-start text-left",
      )}
    >
      {eyebrow ? <span className="eyebrow text-brown">{eyebrow}</span> : null}
      <h2 className="max-w-2xl font-serif text-[clamp(1.75rem,3.4vw,2.75rem)] leading-[1.12]">
        {title}
      </h2>
      {subtitle ? (
        <p className="max-w-xl text-sm leading-relaxed text-muted">{subtitle}</p>
      ) : null}
      {action}
    </div>
  );
}

/* ────────────────────────────── Empty state ────────────────────────────── */
export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 border border-dashed border-line bg-white/40 px-6 py-16 text-center">
      {icon ? <div className="text-sand">{icon}</div> : null}
      <h3 className="font-serif text-xl">{title}</h3>
      {description ? <p className="max-w-sm text-sm text-muted">{description}</p> : null}
      {action}
    </div>
  );
}

/* ────────────────────────────── Spinner / skeleton ────────────────────────────── */
export function Spinner({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent",
        className,
      )}
      aria-hidden
    />
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("shimmer", className)} />;
}
