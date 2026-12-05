/**
 * The two shops. Every category and every product belongs to Men's Fashion,
 * Women's Fashion, or "Both" (a shared thing like Accessories that shows up in
 * either shop).
 *
 * One source of truth for the labels so the admin, the storefront and the
 * database seed an never drift apart again ("Men" in one place, "Men's Fashion"
 * in another).
 */
export type ShopSection = "men" | "women" | "both";

export const SHOP_LABEL: Record<ShopSection, string> = {
  men: "Men's Fashion",
  women: "Women's Fashion",
  both: "Both shops",
};

export const SHOP_SHORT_LABEL: Record<ShopSection, string> = {
  men: "Men's",
  women: "Women's",
  both: "Both",
};

export const SHOP_OPTIONS: { value: ShopSection; label: string; hint: string }[] = [
  { value: "men", label: "Men's Fashion", hint: "Only the men's shop" },
  { value: "women", label: "Women's Fashion", hint: "Only the women's shop" },
  { value: "both", label: "Both shops", hint: "Shows in both, e.g. Accessories" },
];

export const SHOP_HREF: Record<"men" | "women", string> = {
  men: "/men",
  women: "/women",
};

export function shopLabel(section: string | null | undefined, fallback: ShopSection = "both"): string {
  const key = (section ?? fallback) as ShopSection;
  return SHOP_LABEL[key] ?? SHOP_LABEL[fallback];
}
