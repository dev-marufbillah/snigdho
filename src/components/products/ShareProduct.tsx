"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Facebook, Link2, MessageCircle, Share2, X } from "lucide-react";

/**
 * Share sheet. Aarong leans on social sharing for every product; this is the quiet luxury version:
 * a small overlay with the four channels that actually get used in Bangladesh — WhatsApp, Facebook,
 * Messenger-adjacent copy link, and the OS share sheet on phones.
 *
 * No third-party script, no tracking pixel: the links are plain `share` URLs built from the current
 * address, so nothing is loaded from Meta or WhatsApp and the CSP stays closed.
 */
export function ShareProduct({ name, url, whatsapp }: { name: string; url?: string; whatsapp?: string }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [href, setHref] = useState(url ?? "");

  useEffect(() => {
    if (!url) setHref(window.location.href);
  }, [url]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const text = `${name} — SNIGDHO FASHION`;
  const links = [
    {
      label: "WhatsApp",
      icon: MessageCircle,
      href: `https://wa.me/?text=${encodeURIComponent(`${text} ${href}`)}`,
    },
    {
      label: "Facebook",
      icon: Facebook,
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(href)}`,
    },
    {
      label: "Email",
      icon: Link2,
      href: `mailto:?subject=${encodeURIComponent(text)}&body=${encodeURIComponent(href)}`,
    },
  ];

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked — the field below is still selectable */
    }
  };

  const nativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: text, url: href });
        setOpen(false);
        return;
      } catch {
        /* user cancelled */
      }
    }
    void copy();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-muted transition-colors hover:text-ink"
      >
        <Share2 size={13} strokeWidth={1.6} className="transition-transform group-hover:-translate-y-0.5" />
        Share
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-[80] flex items-end justify-center bg-ink/35 p-0 backdrop-blur-[2px] sm:items-center sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={`Share ${name}`}
          onClick={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div className="w-full max-w-md border border-ink/10 bg-ivory p-6 shadow-[0_40px_80px_-50px_rgba(25,21,18,0.8)] sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[9.5px] uppercase tracking-[0.32em] text-ink-soft">Pass it on</p>
                <p className="mt-1.5 font-serif text-[19px] leading-tight text-[#191512]">{name}</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="p-1 text-ink-soft transition-colors hover:text-ink"
              >
                <X size={16} strokeWidth={1.6} />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2">
              {links.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col items-center gap-2 border border-ink/12 px-2 py-3 text-[10px] uppercase tracking-[0.14em] text-ink-soft transition-colors hover:border-ink/35 hover:text-ink"
                >
                  <link.icon size={16} strokeWidth={1.5} />
                  {link.label}
                </a>
              ))}
            </div>

            <div className="mt-3 flex items-stretch gap-2">
              <input
                readOnly
                value={href}
                aria-label="Product link"
                className="min-w-0 flex-1 border border-ink/12 bg-white/60 px-3 py-2.5 text-[11.5px] text-ink-soft outline-none"
                onFocus={(event) => event.currentTarget.select()}
              />
              <button
                type="button"
                onClick={nativeShare}
                className="inline-flex items-center gap-1.5 bg-[#3d2a1f] px-4 text-[10.5px] uppercase tracking-[0.16em] text-ivory transition-colors hover:bg-[#241812]"
              >
                {copied ? <Check size={13} strokeWidth={2} /> : <Copy size={13} strokeWidth={1.6} />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>

            {whatsapp ? (
              <p className="mt-4 text-[10.5px] leading-relaxed text-muted">
                Questions before you send it on? Message us on WhatsApp {whatsapp}.
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
