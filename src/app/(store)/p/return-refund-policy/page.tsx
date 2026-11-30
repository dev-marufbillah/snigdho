import type { Metadata } from "next";
import { buildPageMetadata, PolicyPage } from "@/components/shared/PolicyPage";

// Public, session-free content: cache it at the edge and refresh every 300s.
export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("return-refund-policy", "Return & Refund Policy");
}

export default function Page() {
  return <PolicyPage slug="return-refund-policy" eyebrow="Policies" />;
}
