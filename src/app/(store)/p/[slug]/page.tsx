import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { getPageBySlug } from "@/services/content";
import { formatDate } from "@/lib/utils";

// Public, session-free content: cache it at the edge and refresh every 300s.
export const revalidate = 300;

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPageBySlug(slug);
  if (!page) return { title: "Page not found" };
  return {
    title: page.metaTitle || page.title,
    description: page.metaDescription || page.excerpt,
    alternates: { canonical: `/p/${page.slug}` },
  };
}

/**
 * Dynamic CMS route — any page created in the admin dashboard is reachable at
 * /p/<slug>, and admin-defined slugs (about, faq, policies…) resolve through
 * their own dedicated routes pointing at the same content.
 */
export default async function DynamicPage({ params }: Params) {
  const { slug } = await params;
  const page = await getPageBySlug(slug);
  if (!page) notFound();

  const html = page.content
    .split("\n")
    .map((line) => {
      const safe = line
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
      if (line.startsWith("## ")) return `<h2>${safe.slice(3)}</h2>`;
      if (!line.trim()) return "";
      return `<p>${safe}</p>`;
    })
    .join("");

  return (
    <>
      <PageHeader
        eyebrow="Information"
        title={page.title}
        description={page.excerpt || undefined}
        breadcrumb={[{ label: page.title }]}
      />
      <article className="container-x py-14">
        <div
          className="mx-auto max-w-3xl space-y-3 text-[14px] leading-[1.85] text-ink-soft [&_h2]:mt-8 [&_h2]:font-serif [&_h2]:text-xl [&_h2]:text-ink [&_strong]:text-ink"
          dangerouslySetInnerHTML={{ __html: html }}
        />
        <p className="mx-auto mt-10 max-w-3xl border-t border-line pt-4 text-[11px] uppercase tracking-[0.16em] text-muted">
          Last updated {formatDate(page.updatedAt)}
        </p>
      </article>
    </>
  );
}
