import { prisma, type Prisma } from "db";

interface AuditEntry {
  userId: string;
  email?: string;
  action: string;
  resource?: string;
  resourceId?: string;
  details?: Record<string, string | number | boolean | null>;
  ipAddress?: string;
  userAgent?: string;
}

export async function writeAuditLog(entry: AuditEntry): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        userId: entry.userId,
        email: entry.email,
        action: entry.action,
        resource: entry.resource,
        resourceId: entry.resourceId,
        details: (entry.details ?? undefined) as Prisma.InputJsonValue,
        ipAddress: entry.ipAddress,
        userAgent: entry.userAgent,
      },
    });
  } catch (err) {
    console.error("[Audit] Failed to write audit log:", err);
  }
}
