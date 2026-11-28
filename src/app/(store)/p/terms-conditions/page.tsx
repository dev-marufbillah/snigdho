import type { Metadata } from "next";
import { buildPageMetadata, PolicyPage } from "@/components/shared/PolicyPage";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("terms-conditions", "Terms & Conditions");
}

export default function Page() {
  return <PolicyPage slug="terms-conditions" eyebrow="Policies" />;
}
