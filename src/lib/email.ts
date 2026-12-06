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

export type SendResult = { sent: boolean; provider: "resend" | "smtp" | "none"; error?: string };

export function emailConfigured(): boolean {
  return Boolean(optionalEnv("RESEND_API_KEY") || optionalEnv("SMTP_HOST"));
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
