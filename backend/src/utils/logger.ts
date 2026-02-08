import { db } from "../db";
import { activityLogs } from "../db/schema";

interface LogActivityParams {
  userId?: string;
  userName: string;
  action: string;
  comment?: string;
  ipAddress?: string;
  userAgent?: string;
}

export async function logActivity(params: LogActivityParams): Promise<void> {
  try {
    await db.insert(activityLogs).values({
      userId: params.userId || null,
      userName: params.userName,
      action: params.action,
      comment: params.comment || null,
      ipAddress: params.ipAddress || null,
      userAgent: params.userAgent || null,
    });
  } catch (error) {
    console.error("Failed to log activity:", error);
  }
}
