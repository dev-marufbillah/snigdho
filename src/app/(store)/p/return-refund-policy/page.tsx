import type { Metadata } from "next";
import { buildPageMetadata, PolicyPage } from "@/components/shared/PolicyPage";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("return-refund-policy", "Return & Refund Policy");
}

export default function Page() {
  return <PolicyPage slug="return-refund-policy" eyebrow="Policies" />;
}
