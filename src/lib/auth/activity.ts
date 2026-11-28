import "server-only";
import { connectDB } from "@/lib/db/connect";
import { ActivityLog, type IUser } from "@/models";

export async function logActivity(params: {
  actor: Pick<IUser, "name" | "email">;
  action: string;
  entity: string;
  entityId?: string;
  details?: string;
}): Promise<void> {
  try {
    await connectDB();
    await ActivityLog.create({
      actor: params.actor.name,
      actorEmail: params.actor.email,
      action: params.action,
      entity: params.entity,
      entityId: params.entityId,
      details: params.details,
    });
  } catch (error) {
    // Logging must never break the request flow.
    console.error("[activity-log]", error);
  }
}
