import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { getPageBySlug } from "@/services/content";
import { formatDate } from "@/lib/utils";

/**
 * Renders a CMS page body. Content is authored in the admin dashboard using a
 * deliberately small Markdown subset (## headings, **bold**, - lists, [links]())
 * that is escaped and rendered to HTML here — no raw HTML is ever trusted.
 */
function renderContent(markdown: string): string {
  const escape = (value: string) =>
    value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  const inline = (value: string) =>
    escape(value)
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]*)\)/g, '<a href="$2">$1</a>')
      .replace(/(^|\s)(https?:\/\/[^\s<]+)/g, '$1<a href="$2" target="_blank" rel="noopener noreferrer">$2</a>');

  const lines = markdown.split("\n");
  const html: string[] = [];
  let listOpen = false;

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();

    if (/^\s*[-*]\s+/.test(line)) {
      if (!listOpen) {
        html.push("<ul>");
        listOpen = true;
      }
      html.push(`<li>${inline(line.replace(/^\s*[-*]\s+/, ""))}</li>`);
      continue;
    }
    if (listOpen) {
      html.push("</ul>");
      listOpen = false;
    }

    if (!line.trim()) continue;
    if (line.startsWith("### ")) html.push(`<h3>${inline(line.slice(4))}</h3>`);
    else if (line.startsWith("## ")) html.push(`<h2>${inline(line.slice(3))}</h2>`);
    else if (line.startsWith("# ")) html.push(`<h2>${inline(line.slice(2))}</h2>`);
    else html.push(`<p>${inline(line)}</p>`);
  }
  if (listOpen) html.push("</ul>");
  return html.join("");
}

export async function buildPageMetadata(slug: string, fallbackTitle: string): Promise<Metadata> {
  const page = await getPageBySlug(slug);
  return {
    title: page?.metaTitle || page?.title || fallbackTitle,
    description: page?.metaDescription || page?.excerpt,
    alternates: { canonical: `/${slug}` },
  };
}

export async function PolicyPage({
  slug,
  eyebrow = "Information",
}: {
  slug: string;
  eyebrow?: string;
}) {
  const page = await getPageBySlug(slug);
  if (!page) notFound();

  return (
    <>
      <PageHeader
        eyebrow={eyebrow}
        title={page.title}
        description={page.excerpt || undefined}
        breadcrumb={[{ label: page.title }]}
      />
      <article className="container-x py-14">
        <div className="mx-auto max-w-3xl">
          <div
            className="policy-content text-[14px] leading-[1.85] text-ink-soft"
            dangerouslySetInnerHTML={{ __html: renderContent(page.content) }}
          />
          <p className="mt-10 border-t border-line pt-4 text-[11px] uppercase tracking-[0.16em] text-muted">
            Last updated {formatDate(page.updatedAt)}
          </p>
        </div>
      </article>
      <style>{`
        .policy-content h2 { font-family: var(--font-serif); font-size: 1.35rem; color: var(--color-ink); margin: 2rem 0 .75rem; }
        .policy-content h3 { font-size: 1rem; font-weight: 600; color: var(--color-ink); margin: 1.5rem 0 .5rem; }
        .policy-content p { margin-bottom: .9rem; }
        .policy-content ul { list-style: disc; padding-left: 1.15rem; margin-bottom: 1rem; }
        .policy-content li { margin-bottom: .35rem; }
        .policy-content strong { color: var(--color-ink); font-weight: 600; }
        .policy-content a { color: var(--color-brown); text-decoration: underline; }
      `}</style>
    </>
  );
}
