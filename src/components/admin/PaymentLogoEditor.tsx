"use client";

import { useRef, useState } from "react";
import { Loader2, RotateCcw, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { AdminField, adminInput } from "@/components/admin/ui";
import {
  BankLogo,
  BkashLogo,
  CardNetworksLogo,
  NagadLogo,
  paymentLogoSrc,
  type PaymentLogos,
} from "@/components/shared/PaymentLogos";

/**
 * Admin → Settings → Payments → Brand logos.
 *
 * The site ships with the official bKash / Nagad / Visa / Mastercard vectors, so this is an
 * override, not a requirement: leave a field empty and the official artwork is used. Uploading
 * goes through the same /api/uploads pipeline as product images (Cloudinary), so the owner can
 * swap in a shop-specific mark without a redeploy — and "Use official" puts it straight back.
 */

const METHODS = [
  { key: "bkash", label: "bKash", note: "Wallet card + footer row" },
  { key: "nagad", label: "Nagad", note: "Wallet card + footer row" },
  { key: "visa", label: "Visa", note: "Part of the card lockup" },
  { key: "mastercard", label: "Mastercard", note: "Part of the card lockup" },
  { key: "bank", label: "Bank transfer", note: "Your own bank's mark (optional)" },
] as const;

export function PaymentLogoEditor({
  value,
  onChange,
}: {
  value: PaymentLogos | undefined;
  onChange: (logos: PaymentLogos) => void;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const inputs = useRef<Record<string, HTMLInputElement | null>>({});

  const logos: PaymentLogos = value ?? {};

  function set(key: keyof PaymentLogos, url: string) {
    onChange({ ...logos, [key]: url });
  }

  async function upload(key: string, file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("That file is not an image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Images must be under 5 MB.");
      return;
    }
    setBusy(key);
    try {
      const body = new FormData();
      body.append("file", file);
      body.append("folder", "payment-logos");
      const res = await fetch("/api/uploads", { method: "POST", body });
      const json = (await res.json()) as { ok: boolean; data?: { url: string }; error?: string };
      if (!json.ok || !json.data) throw new Error(json.error ?? "Upload failed.");
      onChange({ ...logos, [key]: json.data.url });
      toast.success("Logo uploaded — save settings to publish it.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Upload failed.";
      /*
       * Uploads need Cloudinary. On a deployment without those keys the API answers 503 instead
       * of writing to the ephemeral /public folder — say what to do in the owner's language
       * rather than repeating the env-var names.
       */
      toast.error(
        /not configured/i.test(message)
          ? "Uploads need image storage on this deployment. Paste a logo URL below instead."
          : message,
      );
    } finally {
      setBusy(null);
    }
  }

  function preview(key: (typeof METHODS)[number]["key"]) {
    if (key === "bkash") return <BkashLogo height={18} src={paymentLogoSrc(logos, "bkash")} />;
    if (key === "nagad") return <NagadLogo height={18} src={paymentLogoSrc(logos, "nagad")} />;
    if (key === "bank") return <BankLogo height={18} src={paymentLogoSrc(logos, "bank")} />;
    return <CardNetworksLogo logos={logos} height={13} />;
  }

  return (
    <div className="border border-line bg-white/70 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-[11px] font-medium uppercase tracking-[0.16em]">Brand logos</h3>
        <p className="text-[11px] text-muted">
          Official artwork is used by default — change it only if you have your own. Upload, or paste a link.
        </p>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {METHODS.map((method) => {
          const custom = logos[method.key];
          return (
            <div key={method.key} className="border border-line bg-white p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex h-8 items-center border border-line/70 bg-white px-2.5">
                  {preview(method.key)}
                </span>
                <span className="text-[10px] uppercase tracking-[0.12em] text-muted">{method.note}</span>
              </div>

              <div className="mt-2 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => inputs.current[method.key]?.click()}
                  className="inline-flex items-center gap-1.5 border border-line px-2 py-1 text-[10.5px] uppercase tracking-[0.1em] transition-colors hover:border-ink/40"
                >
                  {busy === method.key ? <Loader2 size={12} className="animate-spin" /> : <UploadCloud size={12} />}
                  Upload
                </button>
                <button
                  type="button"
                  onClick={() => set(method.key, "")}
                  disabled={!custom}
                  className="inline-flex items-center gap-1.5 border border-line px-2 py-1 text-[10.5px] uppercase tracking-[0.1em] transition-colors hover:border-ink/40 disabled:opacity-40"
                >
                  <RotateCcw size={12} /> Official
                </button>
                <input
                  ref={(el) => {
                    inputs.current[method.key] = el;
                  }}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(event) => upload(method.key, event.target.files?.[0])}
                />
              </div>

              <AdminField label="Image URL (optional)" className="mt-2">
                <input
                  className={adminInput}
                  value={custom ?? ""}
                  onChange={(event) => set(method.key, event.target.value)}
                  placeholder={paymentLogoSrc(undefined, method.key) || "Uses the bank glyph"}
                />
              </AdminField>
            </div>
          );
        })}
      </div>
    </div>
  );
}
