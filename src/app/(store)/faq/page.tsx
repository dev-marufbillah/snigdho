import type { Metadata } from "next";
import { buildPageMetadata, PolicyPage } from "@/components/shared/PolicyPage";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("faq", "FAQ");
}

export default function Page() {
  return <PolicyPage slug="faq" eyebrow="Help centre" />;
}
