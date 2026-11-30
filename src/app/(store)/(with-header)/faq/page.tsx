import type { Metadata } from "next";
import { buildPageMetadata, PolicyPage } from "@/components/shared/PolicyPage";

// Public, session-free content: cache it at the edge and refresh every 300s.
export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("faq", "FAQ");
}

export default function Page() {
  return <PolicyPage slug="faq" eyebrow="Help centre" />;
}
