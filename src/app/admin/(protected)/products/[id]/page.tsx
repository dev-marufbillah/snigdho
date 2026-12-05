import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/guards";
import { connectDB } from "@/lib/db/connect";
import { Category, Collection, Product, type IProduct } from "@/models";
import { AdminPageHeader } from "@/components/admin/ui";
import { ProductForm, type ProductFormValues } from "@/components/admin/ProductForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Edit Product" };

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("products:write");
  const { id } = await params;
  await connectDB();

  const [product, categories, collections] = await Promise.all([
    Product.findById(id).lean<IProduct>(),
    Category.find({}).select("name slug parent section").sort({ name: 1 }).lean<{ _id: string; name: string; slug: string; parent?: string; section?: string }[]>(),
    Collection.find({}).select("name slug").sort({ name: 1 }).lean<{ _id: string; name: string; slug: string }[]>(),
  ]);
  if (!product) notFound();

  const initial: ProductFormValues = {
    _id: String(product._id),
    name: product.name,
    slug: product.slug,
    sku: product.sku,
    section: (product.section ?? "both") as "men" | "women" | "both",
    shortDescription: product.shortDescription ?? "",
    description: product.description,
    price: product.price,
    compareAtPrice: product.compareAtPrice ?? null,
    costPrice: product.costPrice ?? null,
    images: product.images ?? [],
    category: String(product.category),
    categories: (product.categories?.length ? product.categories : [product.category]).map(String),
    subcategory: product.subcategory ? String(product.subcategory) : "",
    subcategories: (product.subcategories?.length
      ? product.subcategories
      : product.subcategory
        ? [product.subcategory]
        : []
    ).map(String),
    collections: (product.collections ?? []).map(String),
    tags: product.tags ?? [],
    sizes: product.sizes ?? [],
    colors: product.colors ?? [],
    variants: (product.variants ?? []).map((variant) => ({
      sku: variant.sku,
      size: variant.size,
      color: variant.color,
      colorHex: variant.colorHex,
      stock: variant.stock,
      price: variant.price,
    })),
    lowStockThreshold: product.lowStockThreshold ?? 5,
    weight: product.weight ?? null,
    status: product.status,
    isFeatured: product.isFeatured,
    isNewArrival: product.isNewArrival,
    isBestSeller: product.isBestSeller,
    returnPolicy: product.returnPolicy ?? "",
    metaTitle: product.metaTitle ?? "",
    metaDescription: product.metaDescription ?? "",
  };

  return (
    <div>
      <AdminPageHeader
        title={product.name}
        description={`SKU ${product.sku} · ${product.status} · stock ${product.stock}`}
      />
      <ProductForm
        initial={initial}
        categories={categories.map((c) => ({ _id: String(c._id), name: c.name, slug: c.slug, parent: c.parent ? String(c.parent) : null, section: c.section ?? "both" }))}
        collections={collections.map((c) => ({ _id: String(c._id), name: c.name, slug: c.slug }))}
      />
    </div>
  );
}
