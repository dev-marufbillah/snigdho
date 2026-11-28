import Link from "next/link";
import { Logo } from "@/components/shared/Logo";
import { ButtonLink } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="flex min-h-[100svh] flex-col items-center justify-center bg-ivory px-6 text-center">
      <Logo />
      <p className="mt-12 text-[11px] font-medium uppercase tracking-[0.32em] text-brown">Error 404</p>
      <h1 className="mt-4 font-serif text-[clamp(2.4rem,7vw,4.5rem)] leading-[1.02]">
        This page has
        <br />
        slipped away
      </h1>
      <p className="mt-5 max-w-md text-sm leading-relaxed text-muted">
        The page you are looking for may have moved, or the link might be incorrect. Let us get you
        back to something beautiful.
      </p>
      <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
        <ButtonLink href="/">Return Home</ButtonLink>
        <ButtonLink href="/shop" variant="outline">Shop the Collection</ButtonLink>
      </div>
      <div className="mt-10 flex flex-wrap items-center justify-center gap-5 text-[11px] uppercase tracking-[0.16em] text-muted">
        <Link href="/collections" className="hover:text-ink">Collections</Link>
        <Link href="/track-order" className="hover:text-ink">Track Order</Link>
        <Link href="/contact" className="hover:text-ink">Contact</Link>
      </div>
    </div>
  );
}
