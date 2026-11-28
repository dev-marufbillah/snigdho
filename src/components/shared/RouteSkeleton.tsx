import { BrandLockup } from "@/components/shared/BrandLoader";

/**
 * Route-level loading state.
 *
 * Two parts, both on brand: a compact wordmark so the visitor knows the site is
 * working, and beige content blocks laid out like the page that is arriving, so
 * the transition does not jump when the real content paints.
 */
export function RouteSkeleton({
  label = "Preparing your page",
  variant = "grid",
}: {
  label?: string;
  variant?: "grid" | "article" | "list";
}) {
  return (
    <div className="pt-28 md:pt-36">
      <div className="container-x flex items-center gap-4 pb-8">
        <BrandLockup size={15} />
      </div>
      <div className="container-x pb-16">
        <p className="mb-8 text-center text-[9.5px] uppercase tracking-[0.32em] text-muted">{label}</p>
        {variant === "article" ? (
          <div className="mx-auto max-w-3xl space-y-4">
            <div className="snigdho-skeleton aspect-[16/9] w-full" />
            {Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="snigdho-skeleton h-3" style={{ width: `${92 - i * 6}%` }} />
            ))}
          </div>
        ) : variant === "list" ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 border border-line p-4">
                <div className="snigdho-skeleton h-16 w-16 shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="snigdho-skeleton h-3 w-1/3" />
                  <div className="snigdho-skeleton h-3 w-1/5" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <>
            <div className="snigdho-skeleton mb-8 h-9 w-64" />
            <div className="snigdho-skeleton mb-10 h-3 w-full max-w-md" />
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i}>
                  <div className="snigdho-skeleton aspect-[4/5] w-full" />
                  <div className="snigdho-skeleton mt-3 h-3 w-3/4" />
                  <div className="snigdho-skeleton mt-2 h-3 w-1/3" />
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
