import type { Metadata } from "next";
import { buildPageMetadata, PolicyPage } from "@/components/shared/PolicyPage";

// Public, session-free content: cache it at the edge and refresh every 300s.
export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("terms-conditions", "Terms & Conditions");
}

export default function Page() {
  return <PolicyPage slug="terms-conditions" eyebrow="Policies" />;
}
