import "server-only";
import { connectDB } from "@/lib/db/connect";
import { Product, type IProduct } from "@/models";
import mongoose from "mongoose";

export interface CartLineInput {
  productId: string;
  size: string;
  color: string;
  quantity: number;
}

export interface PricedLine {
  productId: string;
  name: string;
  slug: string;
  sku: string;
  image?: string;
  size: string;
  color: string;
  price: number;
  quantity: number;
  lineTotal: number;
  availableStock: number;
  issue?: string;
}

/**
 * Re-price a cart on the server from trusted database records.
 * NEVER trust prices, discounts or totals submitted by the browser.
 */
export async function priceCart(
  items: CartLineInput[],
): Promise<{ lines: PricedLine[]; subtotal: number; invalid: string[] }> {
  await connectDB();
  const ids = [...new Set(items.map((i) => i.productId))].filter((id) =>
    mongoose.Types.ObjectId.isValid(id),
  );
  const products = await Product.find({ _id: { $in: ids }, status: "published" }).lean<IProduct[]>();
  const byId = new Map(products.map((p) => [String(p._id), p]));

  const lines: PricedLine[] = [];
  const invalid: string[] = [];

  for (const item of items) {
    const product = byId.get(item.productId);
    if (!product) {
      invalid.push(item.productId);
      continue;
    }
    // Resolve variant (size + color) when the product defines variants.
    let price = product.price;
    let stock = product.stock;
    let issue: string | undefined;

    if (product.variants.length > 0) {
      const variant = product.variants.find(
        (v) => v.size === item.size && v.color === item.color,
      );
      if (!variant) {
        issue = "Selected size/color is unavailable";
        stock = 0;
      } else {
        price = variant.price ?? product.price;
        stock = variant.stock;
      }
    }

    const quantity = Math.max(1, Math.min(99, Math.floor(item.quantity)));
    if (stock < quantity && !issue) issue = `Only ${stock} left in stock`;
    if (stock <= 0 && !issue) issue = "Out of stock";

    lines.push({
      productId: String(product._id),
      name: product.name,
      slug: product.slug,
      sku: product.sku,
      image: product.images[0],
      size: item.size,
      color: item.color,
      price,
      quantity,
      lineTotal: price * quantity,
      availableStock: stock,
      issue,
    });
  }

  const subtotal = lines.reduce((sum, l) => sum + l.lineTotal, 0);
  return { lines, subtotal, invalid };
}
