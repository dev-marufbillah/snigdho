import type { Metadata } from "next";
import { connectDB } from "@/lib/db/connect";
import { ContactMessage } from "@/models";
import { requireAdmin } from "@/lib/auth/guards";
import { AdminPageHeader } from "@/components/admin/ui";
import { MessagesTable } from "@/components/admin/MessagesTable";
import { emailConfigured } from "@/lib/email";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Messages" };

export default async function AdminMessagesPage() {
  await requireAdmin("messages:read");
  await connectDB();
  const unread = await ContactMessage.countDocuments({ status: "new" });

  return (
    <div>
      <AdminPageHeader
        title="Messages"
        description={
          emailConfigured()
            ? "Every contact-form enquiry, newest first. Replying emails the customer."
            : "Every contact-form enquiry, newest first. Email is not configured yet, so replies are saved but not sent — add RESEND_API_KEY or SMTP_HOST in Vercel."
        }
        action={
          unread > 0 ? (
            <span className="bg-brown px-3 py-1.5 text-[10.5px] uppercase tracking-[0.12em] text-ivory">
              {unread} new
            </span>
          ) : undefined
        }
      />
      <MessagesTable />
    </div>
  );
}
