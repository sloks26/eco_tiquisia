import { Request } from 'express';
import { AdminAuditLogModel } from '../models';
import { AuthenticatedRequest } from '../middlewares/auth';

export const logAdminAction = async (
  req: Request,
  action: string,
  targetId?: string,
  meta?: Record<string, string | number | boolean | null>
): Promise<void> => {
  const user = (req as AuthenticatedRequest).user;
  try {
    await AdminAuditLogModel.create({
      actorId: user?.id || 'unknown',
      actorEmail: user?.email || 'unknown',
      action,
      targetId: targetId || undefined,
      meta: meta || undefined,
    });
  } catch (err) {
    console.error(
      JSON.stringify({
        level: 'error',
        event: 'audit_log_write_failed',
        action,
        message: err instanceof Error ? err.message : 'unknown',
      })
    );
  }
};
