import { z } from "zod";
import { connectDB } from "@/lib/db/connect";
import { fail, getClientIp, ok, parseBody, rateLimit, guard } from "@/lib/api";
import mongoose, { Schema } from "mongoose";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  phone: z.string().trim().max(32).optional().or(z.literal("")),
  subject: z.string().trim().min(2, "Enter a subject").max(200),
  message: z.string().trim().min(10, "Please write a little more").max(4000),
});

/** Contact enquiries — stored so no message is lost. */
interface IContactMessage {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  isRead: boolean;
  createdAt: Date;
}

const contactSchema = new Schema<IContactMessage>(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, lowercase: true, index: true },
    phone: String,
    subject: { type: String, required: true },
    message: { type: String, required: true, maxlength: 4000 },
    isRead: { type: Boolean, default: false, index: true },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false },
);

export const ContactMessage =
  (mongoose.models.ContactMessage as mongoose.Model<IContactMessage>) ??
  mongoose.model<IContactMessage>("ContactMessage", contactSchema);

export const POST = guard(async (request: Request) => {
  const limit = rateLimit(`contact:${getClientIp(request)}`, 5, 30 * 60 * 1000);
  if (!limit.allowed) return fail("Too many messages. Please try again later.", 429);

  const payload = await parseBody(request, schema);
  await connectDB();
  await ContactMessage.create({ ...payload, phone: payload.phone || undefined });
  return ok({ received: true }, { status: 201 });
});
