import type { Metadata } from "next";
import { Mail, MapPin, Phone, Clock } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { ContactForm } from "@/components/shared/ContactForm";
import { getSiteSettings } from "@/services/settings";
import { buildPageMetadata, PolicyPage } from "@/components/shared/PolicyPage";
import { getPageBySlug } from "@/services/content";

// Public, session-free content: cache it at the edge and refresh every 300s.
export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("contact", "Contact Us");
}

export default async function ContactPage() {
  const [settings, page] = await Promise.all([getSiteSettings(), getPageBySlug("contact")]);
  const cms = page ? null : <PolicyPage slug="contact" />;

  return (
    <>
      <PageHeader
        eyebrow="Get in touch"
        title={page?.title ?? "Contact Us"}
        description="Our team is available Saturday to Thursday, 10:00 – 19:00 (GMT+6)."
        breadcrumb={[{ label: "Contact" }]}
      />
      <div className="container-x py-14">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <h2 className="font-serif text-2xl">We would love to hear from you</h2>
            <p className="mt-3 max-w-md text-[13.5px] leading-relaxed text-muted">
              Questions about sizing, an order, or a return? Send a message and we will reply within one
              working day. For order-specific enquiries, please include your order number.
            </p>
            <ul className="mt-8 space-y-5 text-[13px]">
              <li className="flex gap-3">
                <Phone size={16} className="mt-0.5 shrink-0 text-brown" strokeWidth={1.5} />
                <div>
                  <p className="text-[10.5px] uppercase tracking-[0.16em] text-muted">Phone / WhatsApp</p>
                  <a href={`tel:${settings.phone.replace(/\s/g, "")}`} className="mt-0.5 block hover:text-brown">{settings.phone}</a>
                </div>
              </li>
              <li className="flex gap-3">
                <Mail size={16} className="mt-0.5 shrink-0 text-brown" strokeWidth={1.5} />
                <div>
                  <p className="text-[10.5px] uppercase tracking-[0.16em] text-muted">Email</p>
                  <a href={`mailto:${settings.contactEmail}`} className="mt-0.5 block hover:text-brown">{settings.contactEmail}</a>
                </div>
              </li>
              <li className="flex gap-3">
                <MapPin size={16} className="mt-0.5 shrink-0 text-brown" strokeWidth={1.5} />
                <div>
                  <p className="text-[10.5px] uppercase tracking-[0.16em] text-muted">Studio</p>
                  <p className="mt-0.5 leading-relaxed">{settings.address}</p>
                </div>
              </li>
              <li className="flex gap-3">
                <Clock size={16} className="mt-0.5 shrink-0 text-brown" strokeWidth={1.5} />
                <div>
                  <p className="text-[10.5px] uppercase tracking-[0.16em] text-muted">Hours</p>
                  <p className="mt-0.5">Saturday – Thursday, 10:00 – 19:00</p>
                </div>
              </li>
            </ul>
            {cms}
          </div>
          <ContactForm />
        </div>
      </div>
    </>
  );
}
