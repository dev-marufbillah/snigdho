import type { Metadata } from "next";
import { buildPageMetadata, PolicyPage } from "@/components/shared/PolicyPage";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("shipping-policy", "Shipping Policy");
}

export default function Page() {
  return <PolicyPage slug="shipping-policy" eyebrow="Policies" />;
}
