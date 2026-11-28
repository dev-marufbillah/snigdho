import { listProducts } from "@/services/products";
import { ok, guard } from "@/lib/api";

/** GET /api/search?q= — lightweight typeahead / search results feed. */
export const GET = guard(async (request: Request) => {
  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim() ?? "";
  const limit = Math.min(12, Math.max(1, Number(url.searchParams.get("limit") ?? 6)));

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
