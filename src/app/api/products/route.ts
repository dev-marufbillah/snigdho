import { ok, guard } from "@/lib/api";
import { listProducts, type ProductQuery } from "@/services/products";

/**
 * GET /api/products — public catalogue feed used by client components.
 * Supports q, category, collection, tag, sort, sizes, colors, minPrice, maxPrice, page, limit.
 */
export const GET = guard(async (request: Request) => {
  const url = new URL(request.url);
  const params = Object.fromEntries(url.searchParams.entries());

  const page = Math.max(1, Number(params.page ?? 1));
  const limit = Math.min(48, Math.max(1, Number(params.limit ?? 12)));

  const result = await listProducts({
    q: params.q || undefined,
    category: params.category || undefined,
    collection: params.collection || undefined,
    sort: (params.sort as ProductQuery["sort"] | undefined) ?? undefined,
    minPrice: params.minPrice ? Number(params.minPrice) : undefined,
    maxPrice: params.maxPrice ? Number(params.maxPrice) : undefined,
    sizes: params.sizes ? params.sizes.split(",").filter(Boolean) : undefined,
    colors: params.colors ? params.colors.split(",").filter(Boolean) : undefined,
    onSale: params.onSale === "true" ? true : undefined,
    inStock: params.inStock === "true" ? true : undefined,
    bestSeller: params.bestSeller === "true" ? true : undefined,
    newArrival: params.newArrival === "true" ? true : undefined,
    page,
    limit,
  });

  return ok(result);
});
