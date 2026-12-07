import type { Metadata } from "next";
import { buildPageMetadata, PolicyPage } from "@/components/shared/PolicyPage";

/**
 * Public policy route.
 *
 * The footer, sitemap and admin page list all link to the bare slug (/privacy-policy), but the
 * content only had a route under /p/…, so every one of these links 404'd. The canonical URL is
 * the bare slug; /p/<slug> stays as the generic CMS route for admin-created pages.
 */
export const revalidate = 300;

const TITLE = "Return & Refund Policy";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("return-refund-policy", TITLE);
}

export default function Page() {
  return <PolicyPage slug="return-refund-policy" eyebrow="Policies" />;
}
