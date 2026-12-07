"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AdminField, adminInput, AdminToggle } from "@/components/admin/ui";
import {
  BankLogo,
  BkashLogo,
  CardNetworksLogo,
  NagadLogo,
  paymentLogoSrc,
  type PaymentLogos,
} from "@/components/shared/PaymentLogos";
import { PaymentLogoEditor } from "@/components/admin/PaymentLogoEditor";
import { cn } from "@/lib/utils";

export interface SettingsValues {
  siteName: string;
  contactEmail: string;
  phone: string;
  address: string;
  currency: string;
  country: string;
  timezone: string;
  colors: { primary: string; secondary: string; accent: string };
  seo: { metaTitle: string; metaDescription: string; ogImage: string; keywords: string; robots: string };
  socials: { facebook: string; instagram: string; youtube: string; tiktok: string };
  whatsapp: { number: string; enabled: boolean; message: string };
  payments: {
    bkash: { enabled: boolean; number: string; accountType: string; instructions: string };
    nagad: { enabled: boolean; number: string; accountType: string; instructions: string };
    bank: {
      enabled: boolean;
      bankName: string;
      accountName: string;
      accountNumber: string;
      branch: string;
      routingNumber: string;
      instructions: string;
    };
    logos: { bkash: string; nagad: string; visa: string; mastercard: string; bank: string };
  };
  store: {
    codEnabled: boolean;
    gatewayEnabled: boolean;
    lowStockThreshold: number;
    allowGuestCheckout: boolean;
    orderPrefix: string;
    announcement: string;
    announcementEnabled: boolean;
  };
}

const TABS = [
  ["general", "General"],
  ["branding", "Branding"],
  ["seo", "SEO"],
  ["socials", "Social"],
  ["whatsapp", "WhatsApp"],
  ["payments", "Payments"],
  ["store", "Store"],
] as const;

/**
 * Fill in anything a saved document is missing.
 *
 * The API `$set`s only what the form posts, so a document written by an older dashboard can be
 * missing whole keys — `whatsapp` once arrived as `{ enabled: true }`, and every `.number.replace()`
 * on this screen threw "Cannot read properties of undefined (reading 'replace')". The page's error
 * boundary caught it, so the owner just saw "This screen could not load" instead of Settings.
 */
function completeSettings(initial: SettingsValues): SettingsValues {
  const group = <T extends object>(fallback: T, value: T | undefined): T => ({
    ...fallback,
    ...(value ?? {}),
  });
  const payments = initial.payments ?? ({} as SettingsValues["payments"]);
  return {
    ...initial,
    colors: group({ primary: "#1c1917", secondary: "#f4efe7", accent: "#5b4030" }, initial.colors),
    seo: group({ metaTitle: "", metaDescription: "", ogImage: "", keywords: "", robots: "index,follow" }, initial.seo),
    socials: group({ facebook: "", instagram: "", youtube: "", tiktok: "" }, initial.socials),
    whatsapp: group({ number: "", enabled: true, message: "" }, initial.whatsapp),
    payments: {
      bkash: group({ enabled: true, number: "", accountType: "Personal", instructions: "" }, payments.bkash),
      nagad: group({ enabled: true, number: "", accountType: "Personal", instructions: "" }, payments.nagad),
      bank: group(
        { enabled: false, bankName: "", accountName: "", accountNumber: "", branch: "", routingNumber: "", instructions: "" },
        payments.bank,
      ),
      logos: group({ bkash: "", nagad: "", visa: "", mastercard: "", bank: "" }, payments.logos),
    },
    store: group(
      {
        codEnabled: true,
        gatewayEnabled: false,
        lowStockThreshold: 5,
        allowGuestCheckout: true,
        orderPrefix: "SNG",
        announcement: "",
        announcementEnabled: true,
      },
      initial.store,
    ),
  };
}

export function SettingsManager({ initial }: { initial: SettingsValues }) {
  const router = useRouter();
  const [form, setForm] = useState<SettingsValues>(() => completeSettings(initial));
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("general");
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function save() {
    setSaving(true);
    setErrors({});
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, logo: "", favicon: "" }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string; fieldErrors?: Record<string, string> };
      if (!json.ok) {
        if (json.fieldErrors) setErrors(json.fieldErrors);
        throw new Error(json.error ?? "Could not save settings.");
      }
      toast.success("Settings saved.");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_300px]">
      <div>
        <div className="mb-3 flex flex-wrap gap-1 border-b border-line">
          {TABS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={cn(
                "-mb-px border-b-2 px-3.5 py-2 text-[11.5px] uppercase tracking-[0.1em] transition-colors",
                tab === key ? "border-brown text-ink" : "border-transparent text-muted hover:text-ink",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="border border-line bg-white/70 p-4">
          {tab === "general" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <AdminField label="Website name *" error={errors.siteName}>
                <input className={adminInput} value={form.siteName} onChange={(event) => setForm({ ...form, siteName: event.target.value })} />
              </AdminField>
              <AdminField label="Contact email *" error={errors.contactEmail}>
                <input className={adminInput} value={form.contactEmail} onChange={(event) => setForm({ ...form, contactEmail: event.target.value })} />
              </AdminField>
              <AdminField label="Phone number *">
                <input className={adminInput} value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
              </AdminField>
              <AdminField label="Currency">
                <input className={adminInput} value={form.currency} onChange={(event) => setForm({ ...form, currency: event.target.value })} />
              </AdminField>
              <AdminField label="Business address" className="sm:col-span-2">
                <textarea rows={2} className={adminInput} value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} />
              </AdminField>
              <AdminField label="Country">
                <input className={adminInput} value={form.country} onChange={(event) => setForm({ ...form, country: event.target.value })} />
              </AdminField>
              <AdminField label="Timezone">
                <input className={adminInput} value={form.timezone} onChange={(event) => setForm({ ...form, timezone: event.target.value })} />
              </AdminField>
            </div>
          ) : null}

          {tab === "branding" ? (
            <div className="grid gap-4 sm:grid-cols-3">
              {(["primary", "secondary", "accent"] as const).map((key) => (
                <AdminField key={key} label={`${key} colour`} error={errors[`colors.${key}`]}>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={form.colors[key]}
                      onChange={(event) => setForm({ ...form, colors: { ...form.colors, [key]: event.target.value } })}
                      aria-label={`${key} colour`}
                      className="h-9 w-12 border border-line bg-white"
                    />
                    <input
                      className={adminInput}
                      value={form.colors[key]}
                      onChange={(event) => setForm({ ...form, colors: { ...form.colors, [key]: event.target.value } })}
                    />
                  </div>
                </AdminField>
              ))}
              <p className="text-[11px] leading-relaxed text-muted sm:col-span-3">
                Colours are stored in the database and exposed as CSS variables. The default theme uses ink, ivory
                and warm brown — changing these affects accent UI such as buttons and links.
              </p>
            </div>
          ) : null}

          {tab === "seo" ? (
            <div className="grid gap-3">
              <AdminField label="Default meta title" error={errors["seo.metaTitle"]}>
                <input className={adminInput} maxLength={200} value={form.seo.metaTitle} onChange={(event) => setForm({ ...form, seo: { ...form.seo, metaTitle: event.target.value } })} />
              </AdminField>
              <AdminField label="Default meta description">
                <textarea rows={3} className={adminInput} maxLength={320} value={form.seo.metaDescription} onChange={(event) => setForm({ ...form, seo: { ...form.seo, metaDescription: event.target.value } })} />
              </AdminField>
              <div className="grid gap-3 sm:grid-cols-2">
                <AdminField label="Open Graph image URL">
                  <input className={adminInput} value={form.seo.ogImage} onChange={(event) => setForm({ ...form, seo: { ...form.seo, ogImage: event.target.value } })} placeholder="/images/hero-1.jpg" />
                </AdminField>
                <AdminField label="Robots directive">
                  <input className={adminInput} value={form.seo.robots} onChange={(event) => setForm({ ...form, seo: { ...form.seo, robots: event.target.value } })} placeholder="index,follow" />
                </AdminField>
              </div>
              <AdminField label="Keywords" hint="Comma-separated">
                <input className={adminInput} value={form.seo.keywords} onChange={(event) => setForm({ ...form, seo: { ...form.seo, keywords: event.target.value } })} />
              </AdminField>
            </div>
          ) : null}

          {tab === "socials" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {(["facebook", "instagram", "youtube", "tiktok"] as const).map((platform) => (
                <AdminField key={platform} label={platform}>
                  <input
                    className={adminInput}
                    value={form.socials[platform]}
                    onChange={(event) => setForm({ ...form, socials: { ...form.socials, [platform]: event.target.value } })}
                    placeholder={`https://${platform}.com/…`}
                  />
                </AdminField>
              ))}
            </div>
          ) : null}

          {tab === "whatsapp" ? (
            <div className="grid gap-3">
              <AdminField
                label="WhatsApp number"
                hint="The number the green button opens. Any format works — 01712 345678, +88 01712-345678 or 8801712345678. Leave it empty to use the phone number above."
              >
                <input
                  className={adminInput}
                  value={form.whatsapp.number}
                  onChange={(event) => setForm({ ...form, whatsapp: { ...form.whatsapp, number: event.target.value } })}
                  placeholder="+8801712345678"
                />
              </AdminField>
              <AdminField
                label="Pre-filled message"
                hint="Already typed in the chat box when a shopper taps the button. Leave empty for the default Banglish greeting."
              >
                <textarea
                  rows={3}
                  className={adminInput}
                  maxLength={400}
                  value={form.whatsapp.message}
                  onChange={(event) => setForm({ ...form, whatsapp: { ...form.whatsapp, message: event.target.value } })}
                  placeholder="Assalamu alaikum, ami ekta product somporke jante chai."
                />
              </AdminField>
              <div className="border border-line bg-white px-2 py-1">
                <AdminToggle
                  checked={form.whatsapp.enabled}
                  onChange={(value) => setForm({ ...form, whatsapp: { ...form.whatsapp, enabled: value } })}
                  label="Show the floating WhatsApp button on the storefront"
                />
              </div>
              <p className="border-l-2 border-[#25D366] bg-[#25D366]/5 px-3 py-2 text-[11px] leading-relaxed text-ink-soft">
                The button appears bottom-right on every storefront page (not in the admin panel) and
                opens <span className="font-medium">wa.me</span> — the WhatsApp app on a phone, WhatsApp
                Web on a desktop. Tap it here to test:{" "}
                <a
                  className="underline"
                  href={`https://wa.me/${(form.whatsapp.number ?? "").replace(/\D/g, "") || (form.phone ?? "").replace(/\D/g, "") || "8801302393194"}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  open chat
                </a>
              </p>
            </div>
          ) : null}

          {tab === "payments" ? (
            <div className="space-y-4">
              <p className="border-l-2 border-emerald-500 bg-emerald-50/50 px-3 py-2 text-[11px] leading-relaxed text-ink-soft">
                <strong className="font-medium">Every method is yours to control.</strong> Switch one off
                and shoppers stop seeing it at checkout; leave it on and they send the money to the
                number or account below, then type the transaction id. You confirm the money in{" "}
                <strong className="font-medium">Orders</strong> and mark the order paid.
              </p>

              <div className="grid gap-3 lg:grid-cols-2">
                {(["bkash", "nagad"] as const).map((wallet) => {
                  const label = wallet === "bkash" ? "bKash" : "Nagad";
                  const logo = paymentLogoSrc(form.payments.logos as PaymentLogos, wallet);
                  return (
                    <div key={wallet} className="border border-line bg-white/70 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="inline-flex h-9 items-center justify-center border border-line/70 bg-white px-2.5">
                            {wallet === "bkash" ? <BkashLogo height={17} src={logo} /> : <NagadLogo height={17} src={logo} />}
                          </span>
                          <span className="text-[12px] font-medium text-ink">{label}</span>
                        </div>
                        <AdminToggle
                          checked={form.payments[wallet].enabled}
                          onChange={(value) =>
                            setForm({
                              ...form,
                              payments: { ...form.payments, [wallet]: { ...form.payments[wallet], enabled: value } },
                            })
                          }
                          label={form.payments[wallet].enabled ? "On" : "Off"}
                        />
                      </div>

                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        <AdminField label={`${label} number`} hint="Where the shopper sends the money.">
                          <input
                            className={adminInput}
                            value={form.payments[wallet].number}
                            onChange={(event) =>
                              setForm({
                                ...form,
                                payments: { ...form.payments, [wallet]: { ...form.payments[wallet], number: event.target.value } },
                              })
                            }
                            placeholder="01302393194"
                          />
                        </AdminField>
                        <AdminField label="Account type">
                          <select
                            className={adminInput}
                            value={form.payments[wallet].accountType}
                            onChange={(event) =>
                              setForm({
                                ...form,
                                payments: { ...form.payments, [wallet]: { ...form.payments[wallet], accountType: event.target.value } },
                              })
                            }
                          >
                            <option value="Personal">Personal</option>
                            <option value="Agent">Agent</option>
                            <option value="Merchant">Merchant</option>
                          </select>
                        </AdminField>
                        <AdminField label="Note shown at checkout (optional)" className="sm:col-span-2">
                          <input
                            className={adminInput}
                            maxLength={500}
                            value={form.payments[wallet].instructions}
                            onChange={(event) =>
                              setForm({
                                ...form,
                                payments: { ...form.payments, [wallet]: { ...form.payments[wallet], instructions: event.target.value } },
                              })
                            }
                            placeholder="Send Money (not Cash Out), then copy the TrxID."
                          />
                        </AdminField>
                      </div>

                      <p className={cn("mt-2 text-[10.5px] leading-relaxed", form.payments[wallet].number && form.payments[wallet].enabled ? "text-emerald-700" : "text-muted")}>
                        {form.payments[wallet].enabled
                          ? form.payments[wallet].number
                            ? "Live at checkout — shoppers can pay with this."
                            : "Add a number to make it live at checkout."
                          : "Hidden from checkout."}
                      </p>
                    </div>
                  );
                })}

                {/* Bank transfer */}
                <div className="border border-line bg-white/70 p-4 lg:col-span-2">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex h-9 items-center justify-center border border-line/70 bg-white px-2.5">
                        <BankLogo height={17} src={paymentLogoSrc(form.payments.logos as PaymentLogos, "bank")} />
                      </span>
                      <span className="text-[12px] font-medium text-ink">Bank transfer</span>
                    </div>
                    <AdminToggle
                      checked={form.payments.bank.enabled}
                      onChange={(value) =>
                        setForm({ ...form, payments: { ...form.payments, bank: { ...form.payments.bank, enabled: value } } })
                      }
                      label={form.payments.bank.enabled ? "On" : "Off"}
                    />
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {(
                      [
                        ["bankName", "Bank name", "e.g. Dutch-Bangla Bank"],
                        ["accountName", "Account holder", "Name on the account"],
                        ["accountNumber", "Account number", "0123456789012"],
                        ["branch", "Branch", "e.g. Gulshan Branch"],
                        ["routingNumber", "Routing number (optional)", "e.g. 090261726"],
                      ] as const
                    ).map(([key, label, placeholder]) => (
                      <AdminField key={key} label={label}>
                        <input
                          className={adminInput}
                          value={form.payments.bank[key]}
                          onChange={(event) =>
                            setForm({ ...form, payments: { ...form.payments, bank: { ...form.payments.bank, [key]: event.target.value } } })
                          }
                          placeholder={placeholder}
                        />
                      </AdminField>
                    ))}
                    <AdminField label="Note shown at checkout (optional)">
                      <input
                        className={adminInput}
                        maxLength={500}
                        value={form.payments.bank.instructions}
                        onChange={(event) =>
                          setForm({ ...form, payments: { ...form.payments, bank: { ...form.payments.bank, instructions: event.target.value } } })
                        }
                        placeholder="Use your order number as the reference."
                      />
                    </AdminField>
                  </div>
                  <p className={cn("mt-2 text-[10.5px] leading-relaxed", form.payments.bank.enabled && form.payments.bank.accountNumber ? "text-emerald-700" : "text-muted")}>
                    {form.payments.bank.enabled
                      ? form.payments.bank.accountNumber
                        ? "Live at checkout — the account details are shown to shoppers."
                        : "Add an account number to make it live at checkout."
                      : "Hidden from checkout."}
                  </p>
                </div>

                {/* Card gateway */}
                <div className="border border-line bg-white/70 p-4 lg:col-span-2">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex h-9 items-center justify-center border border-line/70 bg-white px-3">
                        <CardNetworksLogo logos={form.payments.logos as PaymentLogos} height={13} />
                      </span>
                      <span className="text-[12px] font-medium text-ink">Card — Visa / Mastercard</span>
                    </div>
                    <AdminToggle
                      checked={form.store.gatewayEnabled}
                      onChange={(value) => setForm({ ...form, store: { ...form.store, gatewayEnabled: value } })}
                      label={form.store.gatewayEnabled ? "On" : "Off"}
                    />
                  </div>
                  <p className="mt-2 text-[10.5px] leading-relaxed text-muted">
                    Card money moves through the SSLCommerz gateway, so this switch only works once the
                    merchant credentials are in the server environment. Until then it stays unavailable at
                    checkout and the wallet / bank transfer methods above carry the shop.
                  </p>
                </div>
              </div>

              <PaymentLogoEditor
                value={form.payments.logos}
                onChange={(logos) =>
                  setForm({
                    ...form,
                    payments: {
                      ...form.payments,
                      logos: {
                        bkash: logos.bkash ?? "",
                        nagad: logos.nagad ?? "",
                        visa: logos.visa ?? "",
                        mastercard: logos.mastercard ?? "",
                        bank: logos.bank ?? "",
                      },
                    },
                  })
                }
              />
            </div>
          ) : null}

          {tab === "store" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <AdminField label="Order number prefix">
                <input className={adminInput} value={form.store.orderPrefix} onChange={(event) => setForm({ ...form, store: { ...form.store, orderPrefix: event.target.value.toUpperCase() } })} />
              </AdminField>
              <AdminField label="Low stock threshold">
                <input type="number" min={0} className={adminInput} value={form.store.lowStockThreshold} onChange={(event) => setForm({ ...form, store: { ...form.store, lowStockThreshold: Number(event.target.value) } })} />
              </AdminField>
              <AdminField label="Announcement bar text" className="sm:col-span-2">
                <input className={adminInput} value={form.store.announcement} onChange={(event) => setForm({ ...form, store: { ...form.store, announcement: event.target.value } })} />
              </AdminField>
              <div className="border border-line bg-white px-2 py-1">
                <AdminToggle checked={form.store.codEnabled} onChange={(value) => setForm({ ...form, store: { ...form.store, codEnabled: value } })} label="Cash on Delivery enabled" />
                <AdminToggle
                  checked={form.store.gatewayEnabled}
                  onChange={(value) => setForm({ ...form, store: { ...form.store, gatewayEnabled: value } })}
                  label="Online payment (bKash · Card · Nagad) at checkout"
                />
                <p className="-mt-1 text-[11px] leading-relaxed text-muted">
                  Leave this <strong className="font-medium text-ink-soft">off</strong> while the shop runs on
                  Cash on Delivery only. Turning it on shows the gateway option — it also needs live
                  SSLCommerz credentials on the server, otherwise shoppers see it as unavailable.
                </p>
              </div>
              <div className="border border-line bg-white px-2 py-1">
                <AdminToggle checked={form.store.announcementEnabled} onChange={(value) => setForm({ ...form, store: { ...form.store, announcementEnabled: value } })} label="Show announcement bar" />
              </div>
              <div className="border border-line bg-white px-2 py-1 sm:col-span-2">
                <AdminToggle checked={form.store.allowGuestCheckout} onChange={(value) => setForm({ ...form, store: { ...form.store, allowGuestCheckout: value } })} label="Allow guest checkout" />
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <aside className="space-y-4">
        <div className="border border-line bg-white/70 p-4">
          <p className="text-[10.5px] font-medium uppercase tracking-[0.14em] text-muted">Save changes</p>
          <p className="mt-1 text-[11px] leading-relaxed text-muted">
            Settings are stored in MongoDB and applied across the storefront immediately after saving.
          </p>
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full bg-ink py-2.5 text-[11px] uppercase tracking-[0.12em] text-ivory hover:bg-brown-dark disabled:opacity-60"
          >
            {saving ? <Loader2 size={12} className="animate-spin" /> : null} Save settings
          </button>
        </div>
      </aside>
    </div>
  );
}
