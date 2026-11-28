import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { getNotifications } from "@/services/notifications";
import { NotificationInbox } from "@/components/account/NotificationInbox";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Notifications", robots: { index: false, follow: false } };

export default async function NotificationsPage() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div>
        <h2 className="mb-4 font-serif text-xl">Notifications</h2>
        <p className="text-sm text-muted">
          Please{" "}
          <Link href="/login?next=/account/notifications" className="text-brown underline-offset-2 hover:underline">
            sign in
          </Link>{" "}
          to see your order updates.
        </p>
      </div>
    );
  }

  const items = await getNotifications(user._id);
  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-serif text-xl">Notifications</h2>
          <p className="mt-1 text-[12px] text-muted">Every update about your orders lands here.</p>
        </div>
      </div>
      <NotificationInbox items={items} />
    </div>
  );
}
