import { prisma } from '../config/prisma.js';
import { hashIp } from '../utils/crypto.utils.js';

export interface AuditEventParams {
  userId?: string | null;
  event: string;
  ip?: string;
  userAgent?: string;
  meta?: Record<string, any>;
}

/**
 * Records a security audit event in the database (ANFR-1, AR-8.3).
 * Non-blocking: logs failures gracefully without interrupting auth flows.
 */
export async function logAuditEvent(params: AuditEventParams): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        userId: params.userId || null,
        event: params.event,
        ipHash: hashIp(params.ip),
        userAgent: params.userAgent?.substring(0, 500) || null,
        meta: params.meta || undefined,
      },
    });
  } catch (err: any) {
    console.warn('⚠️ [AuditLog] Failed to persist audit event:', err?.message || err);
  }
}
