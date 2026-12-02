import { Request } from 'express';
import { AuditLog } from '../models/AuditLog';

export async function logAudit(
  req: Request,
  action: string,
  resourceType: string,
  resourceId?: string,
  details?: Record<string, unknown>
): Promise<void> {
  try {
    if (!req.user) return;
    await AuditLog.create({
      actor: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action,
      resourceType,
      resourceId,
      details,
      ipAddress: req.ip,
    });
  } catch (err) {
    console.error('Failed to write audit log:', err);
  }
}
