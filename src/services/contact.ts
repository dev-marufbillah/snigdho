import "server-only";
import { connectDB } from "@/lib/db/connect";
import { ContactMessage, SiteSettings } from "@/models";
import { emailConfigured, isPlaceholderEmail, sendEmail, wrapEmail } from "@/lib/email";
import { env } from "@/lib/env";
import { escapeHtml } from "@/lib/utils";

/**
 * Contact enquiries.
 *
 * The form used to write to the database and stop there — the customer saw a green toast
 * but nothing arrived anywhere, so a message could sit unread forever. Now:
 *
 *  1. every enquiry is stored (nothing is lost even if mail is down),
 *  2. the shop is emailed a copy (reply straight from the inbox),
 *  3. the customer gets an acknowledgement with their own message quoted back,
 *  4. the admin panel shows an inbox with an unread count, where staff can reply —
 *     the reply is emailed and logged against the thread.
 *
 * When `RESEND_API_KEY` / `SMTP_HOST` is missing, mail is skipped and the stored message
 * is flagged as the delivery channel, exactly like the rest of the app.
 */

export type ContactInput = {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
};

/**
 * The address the shop reads enquiries on.
 *
 * `CONTACT_INBOX` (`mrusalauddin76@gmail.com` by default) wins: with no mail provider
 * configured, the FormSubmit relay needs a *verified* address, so the inbox must be
 * predictable. A value set in the admin settings is used when no env var is given.
 */
async function shopInbox(): Promise<string> {
  const fromEnv = process.env.CONTACT_INBOX || process.env.ADMIN_ALERT_EMAIL;
  if (fromEnv) return fromEnv.toLowerCase();
  // Anything set in SiteSettings that is not a mailbox we control is ignored (see isPlaceholderEmail).
  try {
    await connectDB();
    const settings = await SiteSettings.findOne({})
      .select("seo.email store.email contactEmail")
      .lean<{ seo?: { email?: string }; store?: { email?: string }; contactEmail?: string }>();
    const configured = settings?.contactEmail || settings?.store?.email || settings?.seo?.email;
    if (configured && !isPlaceholderEmail(configured)) return configured.toLowerCase();
  } catch {
    // fall through to the default
  }
  return env.email.contactInbox;
}

function row(label: string, value: string) {
  return `<tr><td style="padding:4px 12px 4px 0;color:#7a6f66;font-size:12px;vertical-align:top">${label}</td><td style="padding:4px 0;color:#1c1917;font-size:14px">${escapeHtml(value)}</td></tr>`;
}

export function contactAlertEmail(input: ContactInput & { phone?: string }) {
  const body = `<table role="presentation" style="width:100%">
    ${row("Name", input.name)}
    ${row("Email", input.email)}
    ${input.phone ? row("Phone", input.phone) : ""}
    ${row("Subject", input.subject)}
  </table>
  <p style="margin:18px 0 0;padding:14px;background:#efe9df;border-left:2px solid #3f2c20;white-space:pre-wrap">${escapeHtml(input.message)}</p>
  <p style="margin:16px 0 0;font-size:12px;color:#7a6f66">Reply to this email, or answer from Admin → Messages.</p>`;
  return {
    subject: `New enquiry — ${input.subject}`,
    html: wrapEmail({ heading: "New contact enquiry", body }),
  };
}

export function contactAckEmail(input: ContactInput) {
  const body = `<p style="margin:0 0 14px">Hi ${escapeHtml(input.name.split(" ")[0] || input.name)},</p>
    <p style="margin:0 0 14px">Thank you for writing to SNIGDHO FASHION. We have your message and will reply within one working day.</p>
    <p style="margin:0 0 6px;font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#7a6f66">Your message · ${escapeHtml(input.subject)}</p>
    <p style="margin:0 0 14px;padding:14px;background:#efe9df;border-left:2px solid #3f2c20;white-space:pre-wrap">${escapeHtml(input.message)}</p>
    <p style="margin:0">Warmly,<br/>The SNIGDHO FASHION team</p>`;
  return {
    subject: "We have your message — SNIGDHO FASHION",
    html: wrapEmail({ heading: "Message received", body, footer: "Replying to this email reaches the same inbox." }),
  };
}

export function contactReplyEmail(input: { name: string; subject: string; reply: string; original: string }) {
  const body = `<p style="margin:0 0 14px">Hi ${escapeHtml(input.name.split(" ")[0] || input.name)},</p>
    <div style="margin:0 0 18px;white-space:pre-wrap">${escapeHtml(input.reply)}</div>
    <p style="margin:0 0 6px;font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#7a6f66">You wrote</p>
    <p style="margin:0;padding:14px;background:#efe9df;border-left:2px solid #cdbba6;color:#5a534d;white-space:pre-wrap">${escapeHtml(input.original)}</p>`;
  return {
    subject: `Re: ${input.subject} — SNIGDHO FASHION`,
    html: wrapEmail({ heading: "Our reply", body }),
  };
}

/** Store an enquiry and notify both ends. Mail failures never lose the message. */
export async function receiveContactMessage(input: ContactInput) {
  await connectDB();
  const stored = await ContactMessage.create({ ...input, phone: input.phone || undefined, status: "new" });

  const delivery: { shop: string; customer: string } = { shop: "stored", customer: "stored" };
  if (emailConfigured()) {
    const inbox = await shopInbox();
    const alert = contactAlertEmail(input);
    const sentShop = await sendEmail({ to: inbox, subject: alert.subject, html: alert.html, replyTo: input.email });
    delivery.shop = sentShop.sent ? "emailed" : `failed: ${sentShop.error ?? "unknown"}`;

    const ack = contactAckEmail(input);
    const sentCustomer = await sendEmail({ to: input.email, subject: ack.subject, html: ack.html, replyTo: inbox });
    delivery.customer = sentCustomer.sent ? "emailed" : `failed: ${sentCustomer.error ?? "unknown"}`;

    /*
     * Keep the outcome on the record. FormSubmit answers "activation pending" until the owner
     * clicks their one-time link, so the inbox has to say so instead of implying a mail left.
     */
    const note = `shop ${delivery.shop} · customer ${delivery.customer}`.slice(0, 600);
    await ContactMessage.updateOne({ _id: stored._id }, { $set: { deliveryNote: note } }).catch(() => {});
  }

  return { id: String(stored._id), delivery };
}

/** Admin reply: emails the customer and logs it on the thread. */
export async function replyToContactMessage(id: string, reply: string) {
  await connectDB();
  const found = await ContactMessage.findById(id).lean<{
    _id: unknown;
    name: string;
    email: string;
    subject: string;
    message: string;
  }>();
  if (!found) return { ok: false as const, error: "Message not found." };
  if (!emailConfigured()) {
    return { ok: false as const, error: "Email is not configured (RESEND_API_KEY, SMTP_HOST or the FormSubmit relay), so the reply cannot be sent." };
  }

  const mail = contactReplyEmail({
    name: found.name,
    subject: found.subject,
    reply,
    original: found.message,
  });
  const inbox = await shopInbox();
  const result = await sendEmail({ to: found.email, subject: mail.subject, html: mail.html, replyTo: inbox });
  if (!result.sent) return { ok: false as const, error: result.error ?? "The mail provider rejected the reply." };

  await ContactMessage.updateOne(
    { _id: id },
    {
      $set: { status: "replied", repliedAt: new Date() },
      $push: { replies: { subject: mail.subject, body: reply, to: found.email, sentAt: new Date() } },
    },
  );
  return { ok: true as const };
}

export async function markContactMessage(id: string, status: "new" | "read" | "replied" | "closed") {
  await connectDB();
  await ContactMessage.updateOne({ _id: id }, { $set: { status } });
}

export async function deleteContactMessage(id: string) {
  await connectDB();
  await ContactMessage.deleteOne({ _id: id });
}
