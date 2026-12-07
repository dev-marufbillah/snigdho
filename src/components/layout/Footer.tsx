import Link from "next/link";
import { Banknote, Facebook, Instagram, Youtube } from "lucide-react";
import { TikTokIcon } from "@/components/shared/SocialIcons";
import {
  BkashLogo,
  CardNetworksLogo,
  NagadLogo,
  paymentLogoSrc,
  type PaymentLogos,
} from "@/components/shared/PaymentLogos";
import { Logo } from "@/components/shared/Logo";
import { NewsletterForm } from "@/components/homepage/NewsletterForm";
import type { FooterData } from "@/types";

/**
 * Platform → icon. `tiktok` used to point at `Instagram`, so a TikTok link showed
 * Instagram's camera and two socials looked identical.
 */
const socialIcon: Record<string, typeof Facebook | typeof TikTokIcon> = {
  facebook: Facebook,
  instagram: Instagram,
  youtube: Youtube,
  tiktok: TikTokIcon,
};

/**
 * One payment mark in a uniform white plate. Fixed height and minimum width keep the row optically
 * even — the old row sized each plate to its own logo, so bKash, Nagad and the card lockup all
 * ended up different widths and the line looked untidy.
 */
function PaymentPlate({
  label,
  children,
  wide = false,
}: {
  label: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <span
      className={[
        "inline-flex h-7 items-center justify-center border border-line/80 bg-white px-1.5 sm:h-8 sm:px-2.5",
        wide ? "min-w-[72px] sm:min-w-[86px]" : "min-w-[40px] sm:min-w-[46px]",
      ].join(" ")}
    >
      <span className="sr-only">{label}</span>
      {children}
    </span>
  );
}

/**
 * Which methods the shop has actually switched on. The footer used to print Cash · bKash · Nagad ·
 * cards for every visitor, so with a wallet switched off the shop still advertised it. Now the row
 * is built from the same switches the checkout reads, and a method that is off simply is not there.
 */
export type FooterPayments = {
  cod: boolean;
  bkash: boolean;
  nagad: boolean;
  card: boolean;
  bank: boolean;
};

const ALL_PAYMENTS: FooterPayments = { cod: true, bkash: true, nagad: true, card: true, bank: true };

export function Footer({
  data,
  paymentLogos,
  payments = ALL_PAYMENTS,
}: {
  data: FooterData | null;
  paymentLogos?: PaymentLogos;
  payments?: FooterPayments;
}) {
  const columns = data?.columns?.length
    ? data.columns
    : [
        { title: "Shop", links: [
          { label: "All Products", url: "/shop" },
          { label: "New Arrivals", url: "/new-arrivals" },
          { label: "Best Sellers", url: "/best-sellers" },
          { label: "Sale", url: "/sale" },
        ] },
        { title: "Help", links: [
          { label: "Track Order", url: "/track-order" },
          { label: "Shipping Policy", url: "/shipping-policy" },
          { label: "Return & Refund", url: "/return-refund-policy" },
          { label: "FAQ", url: "/faq" },
        ] },
        { title: "Company", links: [
          { label: "About Us", url: "/about" },
          { label: "Contact", url: "/contact" },
          { label: "Privacy Policy", url: "/privacy-policy" },
          { label: "Terms & Conditions", url: "/terms-conditions" },
        ] },
      ];

  return (
    <footer className="border-t border-line bg-ivory-deep">
      {data?.showNewsletter !== false ? (
        <div className="border-b border-line">
          <div className="container-x py-14">
            <NewsletterForm
              heading="Join the Snigdho Circle"
              description="Early access to new collections, private offers, and styling notes — delivered occasionally."
            />
          </div>
        </div>
      ) : null}

      <div className="container-x grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <Logo />
          <p className="mt-5 max-w-xs text-[13px] leading-relaxed text-muted">
            {data?.description ||
              "Premium winter wear crafted for the modern wardrobe. Elegance in every layer, comfort in every stitch."}
          </p>
          {data?.socials?.length ? (
            <div className="mt-5 flex gap-3">
              {data.socials.map((social) => {
                const Icon = socialIcon[social.platform.toLowerCase()] ?? Facebook;
                return (
                  <a
                    key={social.platform}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.platform}
                    className="flex h-9 w-9 items-center justify-center border border-line text-ink-soft transition-colors hover:border-ink hover:text-ink"
                  >
                    <Icon size={15} strokeWidth={1.5} />
                  </a>
                );
              })}
            </div>
          ) : null}
          <div className="mt-6 space-y-1 text-[13px] text-muted">
            {data?.contact?.phone ? <p>{data.contact.phone}</p> : null}
            {data?.contact?.email ? <p>{data.contact.email}</p> : null}
            {data?.contact?.address ? <p className="max-w-xs">{data.contact.address}</p> : null}
          </div>
        </div>

        {columns.map((column) => (
          <div key={column.title}>
            <h3 className="mb-4 text-[11px] font-medium uppercase tracking-[0.2em] text-ink">
              {column.title}
            </h3>
            <ul className="space-y-2.5">
              {column.links.map((link) => (
                <li key={`${column.title}-${link.url}-${link.label}`}>
                  <Link href={link.url} className="text-[13px] text-muted transition-colors hover:text-ink">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t border-line">
        {/*
          Phones stack this: copyright, then the payment row centred on its own line with breathing
          room underneath, so the fixed WhatsApp button in the corner never sits on top of a logo.
          Desktop keeps one line with the row pinned right, clear of that button via md:pr-16.
        */}
        <div className="container-x flex flex-col items-center gap-4 pb-20 pt-5 text-[11.5px] text-muted md:flex-row md:justify-between md:gap-8 md:pb-5 md:pt-6">
          <p className="order-2 shrink-0 md:order-1">{data?.copyright || `© ${new Date().getFullYear()} SNIGDHO FASHION. All rights reserved.`}</p>

          {/*
            One tidy payment row: three equal plates, each a fixed size, so the marks line up on a
            common baseline instead of floating at different heights. Visually hidden captions keep
            it readable for screen readers while the logos (which already carry brand names) do the
            talking. Kept clear of the floating WhatsApp button on the right.
          */}
          {payments.cod || payments.bkash || payments.nagad || payments.card || payments.bank ? (
          <div className="order-1 flex w-full flex-wrap items-center justify-center gap-2.5 md:order-2 md:w-auto md:justify-end md:gap-3 md:pr-24">
            <span className="hidden items-center gap-1.5 text-[9.5px] uppercase tracking-[0.18em] text-muted lg:inline-flex">
              <Banknote size={11} strokeWidth={1.6} aria-hidden />
              We accept
            </span>

            <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
              {payments.cod ? (
                <PaymentPlate label="Cash on Delivery">
                  <span className="inline-flex items-center gap-1.5 text-[9.5px] font-medium uppercase tracking-[0.12em] text-ink-soft">
                    <Banknote size={12} strokeWidth={1.7} className="text-brown" aria-hidden />
                    Cash
                  </span>
                </PaymentPlate>
              ) : null}

              {payments.bkash ? (
                <PaymentPlate label="bKash">
                  <BkashLogo height={13} src={paymentLogoSrc(paymentLogos, "bkash")} />
                </PaymentPlate>
              ) : null}

              {payments.nagad ? (
                <PaymentPlate label="Nagad">
                  <NagadLogo height={13} src={paymentLogoSrc(paymentLogos, "nagad")} />
                </PaymentPlate>
              ) : null}

              {payments.card || payments.bank ? (
                <>
                  <span className="mx-0.5 hidden h-5 w-px bg-line sm:block" aria-hidden />
                  <PaymentPlate label="Visa, Mastercard and bank transfer" wide>
                    <CardNetworksLogo
                      logos={paymentLogos}
                      height={11}
                      bankSrc={payments.bank ? paymentLogoSrc(paymentLogos, "bank") : undefined}
                    />
                  </PaymentPlate>
                </>
              ) : null}
            </div>
          </div>
          ) : null}
        </div>
      </div>
    </footer>
  );
}
