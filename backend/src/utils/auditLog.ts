import { prisma } from '../config/prisma';

export async function recordAuditLog(params: {
  actorId: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId?: string;
  details?: string;
}): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: params.actorId,
        actorEmail: params.actorEmail,
        action: params.action,
        targetType: params.targetType,
        targetId: params.targetId || null,
        details: params.details || null,
      },
    });
  } catch {
    // Audit logging must not crash primary business transactions if non-critical
  }
}
