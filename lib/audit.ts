import { getDb, nowSec } from "@/lib/db";

export function logAudit(
  actorId: string | null,
  action: string,
  entity?: string,
  entityId?: string,
  meta?: Record<string, unknown>
) {
  getDb()
    .prepare(
      "INSERT INTO auditLogs (actorId,action,entity,entityId,meta,createdAt) VALUES (?,?,?,?,?,?)"
    )
    .run(actorId, action, entity ?? null, entityId ?? null, meta ? JSON.stringify(meta) : null, nowSec());
}

export function createNotification(
  userId: string,
  title: string,
  message: string,
  type = "GENERAL"
) {
  getDb()
    .prepare(
      "INSERT INTO notifications (userId,title,message,type,read,createdAt) VALUES (?,?,?,?,?,?)"
    )
    .run(userId, title, message, type, 0, nowSec());
}