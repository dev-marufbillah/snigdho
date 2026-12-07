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

export function Footer({ data, paymentLogos }: { data: FooterData | null; paymentLogos?: PaymentLogos }) {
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
        <div className="container-x flex flex-col items-center justify-between gap-4 py-5 text-[11.5px] text-muted md:flex-row">
          <p>{data?.copyright || `© ${new Date().getFullYear()} SNIGDHO FASHION. All rights reserved.`}</p>
          {/*
            The payment row used to be a line of text ("Cash on Delivery · bKash · Visa / Mastercard
            (coming soon)"). Real marks read faster and make the accepted methods obvious at a
            glance — Cash on Delivery first, then the mobile wallets, then the cards.
          */}
          <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-2 pr-[74px] md:justify-end md:pr-16">
            <span className="mr-1 inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em]">
              <Banknote size={12} strokeWidth={1.6} /> Cash on Delivery
            </span>
            {[
              { key: "bkash", node: <BkashLogo height={16} src={paymentLogoSrc(paymentLogos, "bkash")} />, label: "bKash" },
              { key: "nagad", node: <NagadLogo height={16} src={paymentLogoSrc(paymentLogos, "nagad")} />, label: "Nagad" },
              {
                key: "bank-cards",
                node: (
                  <CardNetworksLogo
                    logos={paymentLogos}
                    height={12}
                    bankSrc={paymentLogoSrc(paymentLogos, "bank")}
                  />
                ),
                label: "Visa · Mastercard · Bank transfer",
              },
            ].map((item) => (
              <span
                key={item.key}
                title={item.label}
                className="inline-flex h-7 items-center justify-center border border-line/70 bg-white px-2"
              >
                {item.node}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
