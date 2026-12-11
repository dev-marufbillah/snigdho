import { fail, getClientIp, guard, ok, rateLimit } from "@/lib/api";
import { listProducts, type ProductQuery } from "@/services/products";

/**
 * GET /api/products — public catalogue feed used by client components.
 * Supports q, category, collection, tag, sort, sizes, colors, minPrice, maxPrice, page, limit.
 */
export const GET = guard(async (request: Request) => {
  /*
   * The catalogue feed powers the filter browser, so it is chatty — a high ceiling that only stops
   * scripted scraping, not a shopper ticking sizes.
   */
  const feedLimit = rateLimit(`catalogue:${getClientIp(request)}`, 600, 60 * 1000);
  if (!feedLimit.allowed) return fail("Please slow down a moment.", 429);

  const url = new URL(request.url);
  const params = Object.fromEntries(url.searchParams.entries());

  /*
   * Query strings are attacker-controlled. `Number("abc")` is NaN, and a NaN handed to Mongo as a
   * price bound throws a cast error (a 500 with a stack trace in the logs). Everything numeric is
   * therefore parsed through one helper that only ever yields a sane number or `undefined`.
   */
  const num = (value: string | undefined, min: number, max: number): number | undefined => {
    if (value === undefined || value.trim() === "") return undefined;
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return undefined;
    return Math.min(max, Math.max(min, Math.trunc(parsed)));
  };

  const page = num(params.page, 1, 10_000) ?? 1;
  const limit = num(params.limit, 1, 48) ?? 12;

  const result = await listProducts({
    q: params.q || undefined,
    category: params.category || undefined,
    collection: params.collection || undefined,
    sort: (["latest", "price_asc", "price_desc", "popularity", "best_selling"].includes(params.sort ?? "")
      ? (params.sort as ProductQuery["sort"])
      : undefined),
    minPrice: num(params.minPrice, 0, 100_000_000),
    maxPrice: num(params.maxPrice, 0, 100_000_000),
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
