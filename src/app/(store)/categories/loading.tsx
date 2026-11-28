import { Skeleton } from "@/components/ui";

export default function CategoriesLoading() {
  return (
    <div className="pt-28 md:pt-36">
      <div className="border-b border-line bg-ivory-deep/60">
        <div className="container-x pb-10 md:pb-14">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="mt-5 h-10 w-64" />
          <Skeleton className="mt-4 h-3 w-full max-w-md" />
        </div>
      </div>
      <div className="container-x grid gap-10 py-14 lg:grid-cols-[220px_1fr]">
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-3 w-32" />
          ))}
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="aspect-[4/5] sm:col-span-2 lg:col-span-2" />
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="aspect-[4/5]" />
          ))}
        </div>
      </div>
    </div>
  );
}
