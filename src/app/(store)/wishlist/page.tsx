import type { Metadata } from "next";
import Link from "next/link";
import { Heart } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { connectDB } from "@/lib/db/connect";
import { Product, type IProduct } from "@/models";
import { toCard } from "@/services/products";
import { ProductGrid } from "@/components/products/ProductCard";
import { ButtonLink, EmptyState } from "@/components/ui";
import { PageHeader } from "@/components/shared/PageHeader";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Wishlist", robots: { index: false, follow: false } };

export default async function WishlistPage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <>
        <PageHeader eyebrow="Saved" title="Wishlist" breadcrumb={[{ label: "Wishlist" }]} />
        <div className="container-x py-16">
          <EmptyState
            icon={<Heart size={30} strokeWidth={1} />}
            title="Sign in to see your wishlist"
            description="Save pieces you love and come back to them later."
            action={<ButtonLink href="/login?next=%2Fwishlist" size="sm">Sign in</ButtonLink>}
          />
          <p className="mt-4 text-center text-[11.5px] text-muted">
            New here? <Link href="/register?next=%2Fwishlist" className="text-brown underline">Create an account</Link>
          </p>
        </div>
      </>
    );
  }

  await connectDB();
  const ids = (user.wishlist ?? []).map(String);
  const products = ids.length
    ? await Product.find({ _id: { $in: ids }, status: "published" })
        .populate("category", "name")
        .lean<(IProduct & { category?: { name?: string } })[]>()
    : [];

  return (
    <>
      <PageHeader eyebrow="Saved" title="Wishlist" description="Pieces you have saved for later." breadcrumb={[{ label: "Wishlist" }]} />
      <div className="container-x py-14">
        {products.length ? (
          <ProductGrid products={products.map((p) => toCard(p, p.category?.name))} />
        ) : (
          <EmptyState
            icon={<Heart size={30} strokeWidth={1} />}
            title="Nothing saved yet"
            description="Tap the heart on any product to save it here."
            action={<ButtonLink href="/shop" size="sm">Browse the collection</ButtonLink>}
          />
        )}
      </div>
    </>
  );
}
