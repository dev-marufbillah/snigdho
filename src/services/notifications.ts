import "server-only";
import { connectDB } from "@/lib/db/connect";
import { Notification, type INotification, type NotificationKind, type OrderStatus } from "@/models";
import type { Types } from "mongoose";

/** Human wording for each order state, used in inbox messages. */
export const STATUS_COPY: Record<OrderStatus, { title: string; message: (orderNumber: string) => string }> = {
  pending: {
    title: "Order received",
    message: (n) => `We have your order ${n}. Our team is reviewing it now.`,
  },
  confirmed: {
    title: "Order confirmed",
    message: (n) => `Order ${n} is confirmed and will move to processing shortly.`,
  },
  processing: {
    title: "Being prepared",
    message: (n) => `Order ${n} is being packed and prepared for dispatch.`,
  },
  shipped: {
    title: "On its way",
    message: (n) => `Order ${n} has left our studio and is on its way to you.`,
  },
  delivered: {
    title: "Delivered · invoice ready",
    // The invoice only exists once an order is delivered, so this is the moment to
    // hand the customer the PDF — the notification is the delivery mechanism.
    message: (n) =>
      `Order ${n} has been delivered and your invoice is ready. Download the PDF from your order page.`,
  },
  cancelled: {
    title: "Order cancelled",
    message: (n) => `Order ${n} was cancelled. Any payment taken will be refunded.`,
  },
  returned: {
    title: "Return recorded",
    message: (n) => `Order ${n} was returned. Our team will be in touch about the refund.`,
  },
};

/**
 * Writes one inbox notification for a customer.
 * Idempotent for order events: the same order + status key is only written once.
 */
export async function notifyUser(input: {
  userId: string | Types.ObjectId;
  kind: NotificationKind;
  title: string;
  message: string;
  href?: string;
  orderId?: string | Types.ObjectId;
  statusKey?: string;
}): Promise<void> {
  try {
    await connectDB();
    if (input.orderId && input.statusKey) {
      const existing = await Notification.findOne({
        user: input.userId,
        order: input.orderId,
        statusKey: input.statusKey,
      }).lean();
      if (existing) return;
    }
    await Notification.create({
      user: input.userId,
      kind: input.kind,
      title: input.title,
      message: input.message,
      href: input.href,
      order: input.orderId ?? null,
      statusKey: input.statusKey,
    });
  } catch {
    // A failed notification must never break checkout or an admin status change.
  }
}

/** Order-state notification for the customer who placed it. */
export async function notifyOrderStatus(order: {
  user?: Types.ObjectId | string | null;
  orderNumber: string;
  status: OrderStatus;
  note?: string;
  _id: string;
}): Promise<void> {
  if (!order.user) return;
  const copy = STATUS_COPY[order.status];
  if (!copy) return;
  await notifyUser({
    userId: order.user,
    kind: order.status === "pending" ? "order_placed" : "order_status",
    title: `${copy.title} · ${order.orderNumber}`,
    message: order.note ? `${copy.message(order.orderNumber)} ${order.note}` : copy.message(order.orderNumber),
    href: `/account/orders/${order._id}`,
    orderId: order._id,
    statusKey: order.status,
  });
}

export interface InboxItem {
  _id: string;
  kind: NotificationKind;
  title: string;
  message: string;
  href?: string;
  read: boolean;
  createdAt: string;
}

export async function getNotifications(userId: string, limit = 40): Promise<InboxItem[]> {
  try {
    await connectDB();
    const rows = await Notification.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean<INotification[]>();
    return rows.map((row) => ({
      _id: String(row._id),
      kind: row.kind,
      title: row.title,
      message: row.message,
      href: row.href,
      read: Boolean(row.readAt),
      createdAt: new Date(row.createdAt).toISOString(),
    }));
  } catch {
    return [];
  }
}

export async function unreadNotificationCount(userId: string): Promise<number> {
  try {
    await connectDB();
    return await Notification.countDocuments({ user: userId, readAt: null });
  } catch {
    return 0;
  }
}
