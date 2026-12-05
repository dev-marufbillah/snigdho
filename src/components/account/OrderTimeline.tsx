import { cn } from "@/lib/utils";

const STEPS = ["pending", "confirmed", "processing", "shipped", "delivered"] as const;

/**
 * Order progress. Was a rigid flex row whose labels could not wrap, so on a
 * 360–390 px phone "PENDING CONFIRMED PROCESSING SHIPPED DELIVERED" ran past the
 * card border and the last step was cut in half. Phones get a vertical stepper;
 * tablets and desktops keep the horizontal one.
 */
export function OrderTimeline({
  status,
  className,
  size = "md",
}: {
  status: string;
  className?: string;
  size?: "sm" | "md";
}) {
  const activeIndex = STEPS.indexOf(status as (typeof STEPS)[number]);
  const cancelled = ["cancelled", "returned"].includes(status);
  if (cancelled) return null;

  const dot = size === "sm" ? "h-6 w-6 text-[10px]" : "h-7 w-7 text-[10.5px]";

  return (
    <>
      {/* Phones: vertical, every label gets its own line. */}
      <ol className={cn("sm:hidden", className)}>
        {STEPS.map((step, i) => {
          const done = activeIndex >= i;
          const current = activeIndex === i;
          return (
            <li key={step} className="flex gap-3">
              <div className="flex flex-col items-center">
                <span
                  className={cn(
                    "flex shrink-0 items-center justify-center rounded-full border",
                    dot,
                    done ? "border-brown bg-brown text-ivory" : "border-line bg-ivory text-muted",
                  )}
                >
                  {i + 1}
                </span>
                {i < STEPS.length - 1 ? (
                  <span className={cn("my-1 w-px flex-1", activeIndex > i ? "bg-brown" : "bg-line")} />
                ) : null}
              </div>
              <div className={cn("min-w-0 pb-4", i === STEPS.length - 1 && "pb-0")}>
                <p
                  className={cn(
                    "text-[11px] uppercase tracking-[0.12em]",
                    done ? "text-ink" : "text-muted",
                    current && "font-medium",
                  )}
                >
                  {step}
                </p>
                {current ? <p className="text-[10.5px] text-brown">Current stage</p> : null}
              </div>
            </li>
          );
        })}
      </ol>

      {/* Tablet / desktop: horizontal. */}
      <ol className={cn("hidden items-start justify-between gap-1 sm:flex", className)}>
        {STEPS.map((step, i) => (
          <li key={step} className="flex min-w-0 flex-1 flex-col items-center text-center">
            <span className="flex w-full items-center">
              <span
                className={cn(
                  "h-px flex-1",
                  i === 0 ? "bg-transparent" : activeIndex >= i ? "bg-brown" : "bg-line",
                )}
              />
              <span
                className={cn(
                  "flex shrink-0 items-center justify-center rounded-full border",
                  dot,
                  activeIndex >= i ? "border-brown bg-brown text-ivory" : "border-line bg-ivory text-muted",
                )}
              >
                {i + 1}
              </span>
              <span
                className={cn(
                  "h-px flex-1",
                  i === STEPS.length - 1 ? "bg-transparent" : activeIndex > i ? "bg-brown" : "bg-line",
                )}
              />
            </span>
            <span
              className={cn(
                "mt-2 text-[9.5px] uppercase leading-tight tracking-[0.1em]",
                activeIndex >= i ? "text-ink" : "text-muted",
              )}
            >
              {step}
            </span>
          </li>
        ))}
      </ol>
    </>
  );
}
