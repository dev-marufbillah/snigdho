import Image from "next/image";
import Link from "next/link";
import { Logo } from "@/components/shared/Logo";

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="grid min-h-[100svh] lg:grid-cols-2">
      {/* Mobile: the image leads, then the form. Desktop: a full-height editorial panel. */}
      <div className="relative order-first h-[30svh] min-h-[200px] w-full overflow-hidden lg:order-none lg:hidden">
        <Image src="/images/hero-1.jpg" alt="" fill priority sizes="100vw" className="object-cover object-[center_top]" />
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#faf7f2] to-transparent" />
      </div>

      <div className="flex flex-col justify-center px-6 pb-20 pt-12 md:px-16 lg:px-24 lg:py-28">
        <div className="mx-auto w-full max-w-sm">
          <Logo />
          <h1 className="mt-10 font-serif text-[clamp(1.6rem,3.4vw,2.2rem)] leading-tight">{title}</h1>
          {subtitle ? <p className="mt-2 text-[13px] leading-relaxed text-muted">{subtitle}</p> : null}
          <div className="mt-7">{children}</div>
          {footer ? <div className="mt-6">{footer}</div> : null}
          <p className="mt-10 text-[11px] text-muted">
            <Link href="/" className="hover:text-ink">← Back to store</Link>
          </p>
        </div>
      </div>
      <div className="relative hidden overflow-hidden bg-ivory-deep lg:block">
        <Image
          src="/images/hero-1.jpg"
          alt=""
          fill
          priority
          sizes="50vw"
          className="object-cover object-[center_18%]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/75 via-ink/25 to-transparent" />
        <div className="absolute inset-0 flex flex-col justify-end p-12">
          <blockquote className="max-w-sm">
            <p className="font-serif text-3xl leading-[1.2] text-ivory">
              “Elegance is a quiet confidence — worn, not announced.”
            </p>
            <footer className="mt-4 text-[11px] uppercase tracking-[0.2em] text-ivory/70">
              Snigdho Fashion · Winter 2026
            </footer>
          </blockquote>
        </div>
      </div>
    </div>
  );
}
