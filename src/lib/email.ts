import "server-only";

/**
 * Transactional email.
 *
 * Deliberately provider-agnostic: the app talks to Resend when `RESEND_API_KEY`
 * exists, falls back to plain SMTP when `SMTP_HOST` is set, and otherwise reports
 * "not configured" so the caller can decide what to do (log the link, skip a
 * notification) instead of silently pretending an email went out.
 *
 * No provider SDK is compiled in — both paths are HTTPS / SMTP calls, so adding a
 * provider is a configuration change, never a code change.
 */
import { optionalEnv } from "@/lib/env";

export type SendResult = { sent: boolean; provider: "resend" | "smtp" | "formsubmit" | "none"; error?: string };

/**
 * The shop's enquiry inbox. Defaults to the owner's Gmail so a fresh deploy can receive
 * contact messages with **zero API keys** — see the FormSubmit note below.
 */
export function contactInbox(): string {
  return (optionalEnv("CONTACT_INBOX") || optionalEnv("ADMIN_ALERT_EMAIL") || "marufsalauddin76@gmail.com").toLowerCase();
}

/**
 * FormSubmit relay: no API key, no DNS. It forwards a POST of JSON to a verified address,
 * which makes it the right tool for "just send the contact form to my Gmail". One HTML
 * mail is made from the subject/message pair; everything else stays plain text.
 */
function htmlToPlain(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|tr|h[1-6])>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Placeholder addresses from seed data (`hello@snigdho.com`, `admin@snigdho.com`, …) are not
 * real mailboxes. Never route a customer enquiry there — fall back to the owner's inbox.
 */
export function isPlaceholderEmail(address: string): boolean {
  const domain = address.toLowerCase().split("@")[1] ?? "";
  return !domain || /(^|\.)(snigdho\.com|example\.(com|org)|test\.com|localhost)$/.test(domain);
}

function formsubmitEnabled(): boolean {
  return optionalEnv("FORMSUBMIT_ENABLED") !== "false" && Boolean(contactInbox());
}

export function emailConfigured(): boolean {
  return Boolean(optionalEnv("RESEND_API_KEY") || optionalEnv("SMTP_HOST") || formsubmitEnabled());
}

function fromAddress(): string {
  return optionalEnv("EMAIL_FROM", "SNIGDHO FASHION <no-reply@snigdho.com>");
}

function appName(): string {
  return optionalEnv("EMAIL_FROM_NAME", "SNIGDHO FASHION");
}

/** Minimal branded HTML shell — ivory field, serif wordmark, one clear action. */
export function wrapEmail(input: { heading: string; body: string; cta?: { label: string; url: string }; footer?: string }) {
  const cta = input.cta
    ? `<tr><td style="padding:8px 0 28px"><a href="${input.cta.url}" style="display:inline-block;background:#3f2c20;color:#f4efe7;padding:14px 28px;font-family:Arial,sans-serif;font-size:12px;letter-spacing:2px;text-transform:uppercase;text-decoration:none">${input.cta.label}</a></td></tr>`
    : "";
  return `<!doctype html><html><body style="margin:0;background:#efe9df;padding:32px 16px">
<table role="presentation" width="100%" style="max-width:560px;margin:0 auto;background:#f4efe7;border:1px solid #ddd3c4">
<tr><td style="padding:28px 28px 8px;text-align:center;font-family:Georgia,serif;font-size:20px;letter-spacing:6px;color:#1c1917">SNIGDHO</td></tr>
<tr><td style="padding:0 28px 20px;text-align:center;font-family:Arial,sans-serif;font-size:8px;letter-spacing:4px;color:#7a6f66">FASHION</td></tr>
<tr><td style="padding:8px 28px 0;font-family:Georgia,serif;font-size:22px;color:#1c1917">${input.heading}</td></tr>
<tr><td style="padding:12px 28px 20px;font-family:Arial,sans-serif;font-size:14px;line-height:1.7;color:#3a3430">${input.body}</td></tr>
${cta ? `<tr><td style="padding:0 28px">${cta.replace(/^<tr>|<\/tr>$/g, "")}</td></tr>` : ""}
<tr><td style="padding:20px 28px 28px;border-top:1px solid #ddd3c4;font-family:Arial,sans-serif;font-size:11px;line-height:1.6;color:#7a6f66">${input.footer ?? "You are receiving this because you have an account or placed an order with SNIGDHO FASHION."}</td></tr>
</table></body></html>`;
}

/** Send one email. Never throws — returns a result the caller can log. */
export async function sendEmail(input: {
  to: string;
  subject: string;
  html: string;
  text?: string;
  /** Set so hitting "reply" in a mail client answers the human, not no-reply@. */
  replyTo?: string;
}): Promise<SendResult> {
  const key = optionalEnv("RESEND_API_KEY");
  if (key) {
    try {
      // `RESEND_BASE_URL` exists so the send path can be pointed at a local stub in
      // tests — the code that runs in production is then the code that was tested.
      const base = (optionalEnv("RESEND_BASE_URL") || "https://api.resend.com").replace(/\/$/, "");
      const response = await fetch(`${base}/emails`, {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: fromAddress(),
          to: [input.to],
          subject: input.subject,
          html: input.html,
          text: input.text ?? input.html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(),
          ...(input.replyTo ? { reply_to: input.replyTo } : {}),
        }),
      });
      if (!response.ok) {
        const detail = await response.text().catch(() => "");
        return { sent: false, provider: "resend", error: `${response.status} ${detail.slice(0, 200)}` };
      }
      return { sent: true, provider: "resend" };
    } catch (error) {
      return { sent: false, provider: "resend", error: error instanceof Error ? error.message : "network error" };
    }
  }

  /*
   * No provider keys? Fall back to FormSubmit, which relays the message to `contactInbox()`
   * after the owner clicks its one-time activation link. It is a *relay*, not an inbox we
   * own: it accepts a plain message (no HTML template, no `reply_to`), so the text is
   * flattened and the customer's address is written into the body for replying.
   */
  if (formsubmitEnabled() && input.to.toLowerCase() === contactInbox()) {
    try {
      const endpoint = optionalEnv("FORMSUBMIT_ENDPOINT") || `https://formsubmit.co/ajax/${contactInbox()}`;
      /*
       * FormSubmit refuses a request that looks like it came from a local file ("open this page
       * through a web server"), so the call has to carry the site as its origin — a server-side
       * fetch has none by default.
       */
      const site = (optionalEnv("SITE_URL") || optionalEnv("NEXT_PUBLIC_SITE_URL") || "https://snigdho-eight.vercel.app").replace(/\/$/, "");
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Origin: site,
          Referer: `${site}/contact`,
        },
        body: JSON.stringify({
          _subject: input.subject,
          _template: "table",
          _captcha: "false",
          ReplyTo: input.replyTo ?? "",
          message: `${htmlToPlain(input.html)}${input.replyTo ? `\n\n— reply directly to: ${input.replyTo}` : ""}`,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as { success?: string | boolean; message?: string };
      if (data.success === "false" || data.success === false) {
        return { sent: false, provider: "formsubmit", error: data.message ?? "FormSubmit rejected the message" };
      }
      return { sent: true, provider: "formsubmit" };
    } catch (error) {
      return { sent: false, provider: "formsubmit", error: error instanceof Error ? error.message : "network error" };
    }
  }

  const host = optionalEnv("SMTP_HOST");
  if (host) {
    try {
      // Imported lazily so the Resend path never pays for the SMTP client.
      const { createTransport } = await import("nodemailer");
      const transport = createTransport({
        host,
        port: Number(optionalEnv("SMTP_PORT", "587")),
        secure: optionalEnv("SMTP_SECURE", "false") === "true",
        auth: optionalEnv("SMTP_USER")
          ? { user: optionalEnv("SMTP_USER"), pass: optionalEnv("SMTP_PASS") }
          : undefined,
      });
      await transport.sendMail({
        from: fromAddress(),
        to: input.to,
        replyTo: input.replyTo,
        subject: input.subject,
        html: input.html,
        text: input.text,
      });
      return { sent: true, provider: "smtp" };
    } catch (error) {
      return { sent: false, provider: "smtp", error: error instanceof Error ? error.message : "smtp error" };
    }
  }

  return { sent: false, provider: "none", error: "No email provider configured" };
}

/* ───────────────────────── templates ───────────────────────── */

export function passwordResetEmail(resetUrl: string) {
  return {
    subject: `${appName()} — reset your password`,
    html: wrapEmail({
      heading: "Reset your password",
      body: `We received a request to reset the password for your ${appName()} account. The link below works for one hour and can only be used once.<br><br>If this was not you, you can ignore this email — your password stays as it is.`,
      cta: { label: "Reset password", url: resetUrl },
    }),
  };
}

export function orderStatusEmail(input: { orderNumber: string; heading: string; message: string; href: string }) {
  return {
    subject: `Order ${input.orderNumber} — ${input.heading}`,
    html: wrapEmail({
      heading: input.heading,
      body: `${input.message}<br><br>Order reference: <strong>${input.orderNumber}</strong>`,
      cta: { label: "View order", url: input.href },
    }),
  };
}

export function orderConfirmationEmail(input: { orderNumber: string; total: string; href: string }) {
  return {
    subject: `We have your order ${input.orderNumber}`,
    html: wrapEmail({
      heading: "Thank you — your order is in",
      body: `We have received order <strong>${input.orderNumber}</strong> for <strong>${input.total}</strong>. Our team is reviewing it now, and we will email you again the moment it is confirmed.<br><br>You can follow every step from your account, or look it up any time with your order number.`,
      cta: { label: "View your order", url: input.href },
    }),
  };
}

export function lowStockEmail(input: { items: { name: string; stock: number; threshold: number }[] }) {
  const rows = input.items
    .map((i) => `<li style="margin-bottom:6px"><strong>${i.name}</strong> — ${i.stock} left (alert at ${i.threshold})</li>`)
    .join("");
  return {
    subject: `${input.items.length} product${input.items.length === 1 ? "" : "s"} running low`,
    html: wrapEmail({
      heading: "Low stock",
      body: `These products are at or below their alert threshold:<ul style="padding-left:18px;margin:10px 0">${rows}</ul>Restock from the admin panel so they stay purchasable.`,
    }),
  };
}
