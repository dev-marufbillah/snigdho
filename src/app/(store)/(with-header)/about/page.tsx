import type { Metadata } from "next";
import Image from "next/image";
import { buildPageMetadata, PolicyPage } from "@/components/shared/PolicyPage";

// Public, session-free content: cache it at the edge and refresh every 300s.
export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("about", "About Us");
}

export default function AboutPage() {
  return (
    <>
      <div className="relative h-[46vh] min-h-[320px] w-full overflow-hidden bg-beige">
        <Image src="/images/hero-2.jpg" alt="Snigdho Fashion studio" fill priority sizes="100vw" className="object-cover object-[center_30%]" />
        <div className="absolute inset-0 bg-ink/25" />
        <div className="container-x relative flex h-full items-end pb-12">
          <div>
            <p className="text-[10.5px] uppercase tracking-[0.32em] text-ivory/80">Snigdho Fashion</p>
            <h1 className="mt-3 font-serif text-[clamp(2rem,5vw,3.6rem)] leading-none text-ivory">
              Elegance in every layer
            </h1>
          </div>
        </div>
      </div>
      <PolicyPage slug="about" eyebrow="Our story" />
    </>
  );
}
