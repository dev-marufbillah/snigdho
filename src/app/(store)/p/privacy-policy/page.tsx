import type { Metadata } from "next";
import { buildPageMetadata, PolicyPage } from "@/components/shared/PolicyPage";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("privacy-policy", "Privacy Policy");
}

export default function Page() {
  return <PolicyPage slug="privacy-policy" eyebrow="Policies" />;
}
