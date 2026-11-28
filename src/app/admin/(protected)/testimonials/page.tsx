import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { requireAdmin } from "@/lib/auth/guards";
import { AdminPageHeader } from "@/components/admin/ui";
import { TestimonialsManager } from "@/components/admin/TestimonialsManager";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Testimonials" };

export default async function AdminTestimonialsPage() {
  await requireAdmin("content:write");

  return (
    <div>
      <AdminPageHeader
        title="Testimonials"
        description="Customer quotes shown in the homepage testimonials section. Toggle the section itself in the Homepage builder."
        action={
          <Link
            href="/admin/homepage"
            className="flex items-center gap-1 border border-line bg-white px-3.5 py-2 text-[11px] uppercase tracking-[0.1em] hover:border-ink"
          >
            Homepage builder <ArrowUpRight size={12} />
          </Link>
        }
      />
      <TestimonialsManager />
    </div>
  );
}
