import { listProducts } from "@/services/products";
import { fail, getClientIp, ok, guard, rateLimit } from "@/lib/api";

/** GET /api/search?q= — lightweight typeahead / search results feed. */
export const GET = guard(async (request: Request) => {
  /* Typeahead is fired on almost every keystroke — a generous ceiling, but a ceiling. */
  const limitPerMinute = rateLimit(`search:${getClientIp(request)}`, 120, 60 * 1000);
  if (!limitPerMinute.allowed) return fail("Please slow down a moment.", 429);

  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim() ?? "";
  const rawLimit = Number(url.searchParams.get("limit") ?? 6);
  const limit = Number.isFinite(rawLimit) ? Math.min(12, Math.max(1, Math.trunc(rawLimit))) : 6;

  if (q.length < 2) return ok({ products: [], total: 0 });

  const { products, total } = await listProducts({ q, limit, sort: "popularity" });
  return ok({
    products: products.map((p) => ({
      _id: p._id,
      name: p.name,
      slug: p.slug,
      price: p.price,
      image: p.images[0] ?? null,
    })),
    total,
  });
});
