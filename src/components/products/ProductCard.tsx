import Image from "next/image";
import Link from "next/link";
import { formatBDT, discountPercent, cn } from "@/lib/utils";
import type { ProductCardData } from "@/types";
import { ProductCardReveal } from "@/components/products/ProductCardReveal";

export function ProductCard({
  product,
  priority = false,
  className,
}: {
  product: ProductCardData;
  priority?: boolean;
  className?: string;
}) {
  const off = discountPercent(product.price, product.compareAtPrice ?? undefined);
  const soldOut = product.stock <= 0;

  return (
    /*
      `card-reveal` is the phone's answer to hover: tapping (or focusing) the card plays
      the same transition the desktop hover gives — the "View product" bar rises from the
      bottom edge and the second photo fades in. Nothing shows before that.
    */
    <article
      /*
        `card-anim` carries the scroll arrival (rise + fade, then hover lift), measured and staggered
        per row by ScrollMotion; `card-reveal` is the phone's tap-to-reveal behaviour. The photo zoom
        lives on the `.card-photo` wrapper, so the <img>'s own Tailwind zoom keeps working.
      */
      data-reveal-child
      /* `data-tilt` = the card leans toward the cursor (see Tilt3D); the CSS lives in globals.css. */
      data-tilt
      className={cn("card-anim card-reveal group relative flex flex-col", className)}
    >
      <Link
        href={`/product/${product.slug}`}
        className="relative block aspect-[3/4] w-full overflow-hidden bg-beige"
        aria-label={product.name}
      >
        <span className="card-photo absolute inset-0 block">
          {product.images[0] ? (
            <Image
              src={product.images[0]}
              alt={product.name}
              fill
              priority={priority}
              loading={priority ? undefined : "lazy"}
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.04]"
            />
          ) : (
            <span className="flex h-full items-center justify-center text-xs text-muted">No image</span>
          )}
          {product.images[1] ? (
            <Image
              src={product.images[1]}
              alt=""
              aria-hidden
              fill
              loading="lazy"
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="card-reveal-image object-cover opacity-0 transition-opacity duration-700 group-hover:opacity-100"
            />
          ) : null}
        </span>

        <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          {off > 0 ? (
            <span className="bg-[#5b4030] px-2 py-1 text-[9.5px] font-medium uppercase tracking-[0.14em] text-ivory">
              −{off}%
            </span>
          ) : null}
          {product.isNewArrival ? (
            <span className="bg-ivory/95 px-2 py-1 text-[9.5px] font-medium uppercase tracking-[0.14em] text-ink">
              New
            </span>
          ) : null}
          {soldOut ? (
            <span className="bg-ink/85 px-2 py-1 text-[9.5px] font-medium uppercase tracking-[0.14em] text-ivory">
              Sold out
            </span>
          ) : null}
        </div>

        {/* Light that follows the cursor across the card. Purely decorative, pointer-events none. */}
        <span className="card-glare pointer-events-none absolute inset-0 z-[5]" aria-hidden />

        <span className="card-reveal-cta pointer-events-none absolute inset-x-3 bottom-3 translate-y-2 bg-ink/90 py-2.5 text-center text-[10.5px] font-medium uppercase tracking-[0.18em] text-ivory opacity-0 transition-all duration-500 ease-out group-hover:translate-y-0 group-hover:opacity-100">
          View Product
        </span>
      </Link>
      <ProductCardReveal />

      <div className="flex flex-1 flex-col pt-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-[13.5px] font-medium leading-snug text-ink">
            <Link href={`/product/${product.slug}`} className="hover:text-brown">
              {product.name}
            </Link>
          </h3>
        </div>
        {product.categoryName ? (
          <p className="mt-0.5 text-[11px] uppercase tracking-[0.14em] text-muted">{product.categoryName}</p>
        ) : null}
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-[13.5px] font-medium text-ink">{formatBDT(product.price)}</span>
          {product.compareAtPrice && product.compareAtPrice > product.price ? (
            <span className="text-[11.5px] text-muted line-through">{formatBDT(product.compareAtPrice)}</span>
          ) : null}
        </div>
        {product.colors?.length ? (
          <div className="mt-2.5 flex items-center gap-1.5">
            {product.colors.slice(0, 4).map((color) => (
              <span
                key={color.name}
                title={color.name}
                className="h-3 w-3 rounded-full border border-line"
                style={{ background: color.hex }}
              />
            ))}
          </div>
        ) : null}
      </div>
      <ProductCardReveal />
    </article>
  );
}

export function ProductGrid({
  products,
  className,
}: {
  products: ProductCardData[];
  className?: string;
}) {
  return (
    <div className={cn("product-grid grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4", className)}>
      {products.map((product, i) => (
        <ProductCard key={product._id} product={product} priority={i < 4} />
      ))}
    </div>
  );
}
