import db from "../db";
import { auditLogsTable } from "../db/schema";

type AuditInput = {
  actorUserId?: number | null;
  action: string;
  entityType: string;
  entityId?: number | null;
  metadata?: Record<string, unknown>;
};

function safeSerializeMetadata(metadata?: Record<string, unknown>): string | null {
  if (!metadata) return null;

  try {
    return JSON.stringify(metadata);
  } catch {
    return JSON.stringify({ serializationError: true });
  }
}

export async function logAuditEvent(input: AuditInput): Promise<void> {
  await db.insert(auditLogsTable).values({
    actorUserId: input.actorUserId ?? null,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId ?? null,
    metadata: safeSerializeMetadata(input.metadata),
  });
}
