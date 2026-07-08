import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function logActivity(params: {
  userId: string;
  userName: string;
  userRole: string;
  action: string;
  entity: string;
  entityId: string;
  comment?: string;
  oldValue?: string;
  newValue?: string;
  ipAddress?: string;
  userAgent?: string;
}) {
  try {
    await prisma.activityLog.create({
      data: {
        userId: params.userId,
        userName: params.userName,
        userRole: params.userRole,
        action: params.action,
        entity: params.entity,
        entityId: params.entityId,
        comment: params.comment,
        oldValue: params.oldValue,
        newValue: params.newValue,
        ipAddress: params.ipAddress || '127.0.0.1',
        userAgent: params.userAgent || 'Local Dev Environment'
      }
    });
    console.log(`[AuditLog] ${params.action} on ${params.entity}:${params.entityId} by ${params.userName}`);
  } catch (error) {
    console.error('[AuditLog Error]', error);
  }
}
