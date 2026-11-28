import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function PageHeader({
  eyebrow,
  title,
  description,
  breadcrumb = [],
  align = "center",
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  breadcrumb?: { label: string; href?: string }[];
  align?: "center" | "left";
  className?: string;
}) {
  return (
    <header className={cn("border-b border-line bg-ivory-deep/60 pt-28 md:pt-36", className)}>
      <div className="container-x pb-10 md:pb-14">
        <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
          <Link href="/" className="hover:text-ink">Home</Link>
          {breadcrumb.map((crumb) => (
            <span key={crumb.label} className="flex items-center gap-1.5">
              <ChevronRight size={11} className="text-line" />
              {crumb.href ? (
                <Link href={crumb.href} className="hover:text-ink">{crumb.label}</Link>
              ) : (
                <span className="text-ink-soft">{crumb.label}</span>
              )}
            </span>
          ))}
        </nav>
        <div className={cn(align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-3xl")}>
          {eyebrow ? <p className="eyebrow mb-3 text-brown">{eyebrow}</p> : null}
          <h1 className="font-serif text-[clamp(1.9rem,4.5vw,3.2rem)] leading-[1.06]">{title}</h1>
          {description ? (
            <p className="mt-4 text-sm leading-relaxed text-muted md:text-[14.5px]">{description}</p>
          ) : null}
        </div>
      </div>
    </header>
  );
}
