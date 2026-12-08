import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Guide (বাংলা)" };

/**
 * Admin → Guide (বাংলা).
 *
 * The owner asked for the whole workflow written out in Bangla so he can read it once and then
 * manage everything himself. The manual is a self-contained HTML file (`admin-guide-bn.html`, also
 * kept in the repo and as a PDF) which is served here verbatim inside the admin shell's content
 * area, so it is one click from any screen and stays readable on a phone.
 */
export default async function AdminGuidePage() {
  await requireAdmin("dashboard:view");
  const file = path.join(process.cwd(), "admin-guide-bn.html");
  const html = await readFile(file, "utf8").catch(() => "");

  /* Only the <body> of the manual is embedded; its own <style> is injected above it. */
  const style = html.match(/<style>([\s\S]*?)<\/style>/)?.[1] ?? "";
  const body = html.match(/<body>([\s\S]*?)<\/body>/)?.[1] ?? "<p>Guide file is missing.</p>";

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border border-line bg-white/70 px-4 py-3">
        <p className="text-[11.5px] text-muted">
          পুরো গাইডটা প্রিন্ট করতে চাইলে নিচের বাটন চাপুন (PDF হিসেবেও সেভ করা যাবে)।
        </p>
        <a
          href="/guide/index.html"
          target="_blank"
          rel="noopener noreferrer"
          className="border border-line bg-white px-3 py-1.5 text-[10.5px] uppercase tracking-[0.12em] text-ink-soft hover:border-ink hover:text-ink"
        >
          Print / PDF
        </a>
      </div>
      <style dangerouslySetInnerHTML={{ __html: style }} />
      <div className="admin-guide-doc" dangerouslySetInnerHTML={{ __html: body }} />
    </div>
  );
}
