import { db } from '../db';
import { auditLogs } from '../db/schema';

export interface AuditEntry {
	actorId?: string | null;
	action: string;
	targetEntity: string;
	targetId?: string | null;
	metadata?: Record<string, unknown> | null;
}

export const AuditLogService = {
	async logAction(entry: AuditEntry): Promise<void> {
		try {
			await db.insert(auditLogs).values({
				actorId: entry.actorId ?? null,
				action: entry.action,
				targetEntity: entry.targetEntity,
				targetId: entry.targetId ?? null,
				metadata: entry.metadata ?? null
			});
		} catch (err) {
			console.error('[audit] Failed to write audit log:', err);
		}
	}
};
