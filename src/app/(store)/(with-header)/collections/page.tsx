import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getCollections } from "@/services/content";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/ui";
import { SHOP_SHORT_LABEL } from "@/lib/shops";

// Public, session-free content: cache it at the edge and refresh every 120s.
export const revalidate = 120;

export const metadata: Metadata = {
  title: "Collections",
  description: "Curated edits from SNIGDHO FASHION — seasonal stories, styled head to toe.",
  alternates: { canonical: "/collections" },
};

export default async function CollectionsPage() {
  const collections = await getCollections();

  return (
    <>
      <PageHeader
        eyebrow="Curated"
        title="Collections"
        description="Seasonal edits built around a mood — each one a complete wardrobe story."
        breadcrumb={[{ label: "Collections" }]}
      />
      <div className="container-x py-16">
        {collections.length ? (
          <div className="grid gap-6 md:grid-cols-2">
            {collections.map((collection) => (
              <Link
                key={String(collection._id)}
                href={`/collections/${collection.slug}`}
                className="group relative block aspect-[16/10] overflow-hidden bg-beige"
              >
                {collection.banner ? (
                  <Image
                    src={collection.banner}
                    alt={collection.name}
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-cover transition-transform duration-[1000ms] group-hover:scale-[1.03]"
                  />
                ) : null}
                <div className="absolute inset-0 bg-gradient-to-t from-ink/65 via-ink/10 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-6 md:p-8">
                  <div>
                    <span className="mb-2 inline-block border border-ivory/40 px-2 py-0.5 text-[9px] uppercase tracking-[0.16em] text-ivory/85">
                      {SHOP_SHORT_LABEL[collection.section ?? "both"] ?? "Both"}
                    </span>
                    <h2 className="font-serif text-2xl text-ivory md:text-3xl">{collection.name}</h2>
                    {collection.description ? (
                      <p className="mt-1.5 max-w-sm text-[12.5px] leading-relaxed text-ivory/80">
                        {collection.description}
                      </p>
                    ) : null}
                  </div>
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-ivory/40 text-ivory transition-colors group-hover:bg-ivory group-hover:text-ink">
                    <ArrowRight size={16} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState title="No collections yet" description="Collections created in the admin dashboard appear here." />
        )}
      </div>
    </>
  );
}
