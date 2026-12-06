import { Skeleton } from "@/components/ui";

/**
 * Admin skeleton.
 *
 * Admin pages are `force-dynamic` and hit Mongo on every request, so the first byte can wait a
 * second. Without a `loading.tsx` the click felt dead; this paints the shape immediately.
 */
export default function AdminLoading() {
  return (
    <div className="mx-auto max-w-[1400px] px-5 py-7" aria-busy="true" aria-live="polite">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Skeleton className="h-3 w-24" />
          <Skeleton className="mt-3 h-7 w-56" />
        </div>
        <Skeleton className="h-10 w-32" />
      </div>
      <div className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="border border-line bg-white p-4">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="mt-4 h-7 w-24" />
            <Skeleton className="mt-3 h-3 w-28" />
          </div>
        ))}
      </div>
      <div className="mt-4 border border-line bg-white">
        <div className="border-b border-line px-4 py-3">
          <Skeleton className="h-3 w-40" />
        </div>
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 border-b border-line/60 px-4 py-3.5 last:border-0">
            <Skeleton className="h-9 w-9" />
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="ml-auto h-3 w-16" />
            <Skeleton className="h-3 w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}
