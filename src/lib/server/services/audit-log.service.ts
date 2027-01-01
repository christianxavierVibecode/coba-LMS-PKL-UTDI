import { db } from '../db';
import { and, count, desc, eq, gte, ilike, lt, or, type SQL } from 'drizzle-orm';
import { auditLogs } from '../db/schema';

export interface AuditEntry {
	actorId?: string | null;
	actorName?: string | null;
	actorEmail?: string | null;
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
				actorNameSnapshot: entry.actorName ?? null,
				actorEmailSnapshot: entry.actorEmail ?? null,
				action: entry.action,
				targetEntity: entry.targetEntity,
				targetId: entry.targetId ?? null,
				metadata: entry.metadata ?? null
			});
		} catch (err) {
			console.error('[audit] Failed to write audit log:', err);
		}
	},

	async list(
		filters: {
			action?: string;
			targetEntity?: string;
			search?: string;
			from?: string;
			to?: string;
			page?: number;
			pageSize?: number;
		} = {}
	) {
		const page = Math.max(1, filters.page ?? 1);
		const pageSize = Math.min(100, Math.max(1, filters.pageSize ?? 20));
		const conditions: SQL[] = [];
		if (filters.action) conditions.push(eq(auditLogs.action, filters.action));
		if (filters.targetEntity) conditions.push(eq(auditLogs.targetEntity, filters.targetEntity));
		if (filters.search) {
			const searchCondition = or(
				ilike(auditLogs.actorNameSnapshot, `%${filters.search}%`),
				ilike(auditLogs.actorEmailSnapshot, `%${filters.search}%`)
			);
			if (searchCondition) conditions.push(searchCondition);
		}
		if (filters.from) conditions.push(gte(auditLogs.createdAt, new Date(filters.from)));
		if (filters.to) {
			const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(filters.to);
			const endDate = new Date(isDateOnly ? `${filters.to}T23:59:59.999Z` : filters.to);
			conditions.push(lt(auditLogs.createdAt, endDate));
		}

		const where = conditions.length ? and(...conditions) : undefined;
		const [rows, [totalRow]] = await Promise.all([
			db
				.select()
				.from(auditLogs)
				.where(where)
				.orderBy(desc(auditLogs.createdAt))
				.limit(pageSize)
				.offset((page - 1) * pageSize),
			db.select({ value: count() }).from(auditLogs).where(where)
		]);
		const total = Number(totalRow?.value ?? 0);
		return {
			items: rows,
			total,
			page,
			pageSize,
			totalPages: Math.max(1, Math.ceil(total / pageSize))
		};
	},

	async deleteOlderThan(days: number): Promise<number> {
		const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
		const deleted = await db
			.delete(auditLogs)
			.where(lt(auditLogs.createdAt, cutoff))
			.returning({ id: auditLogs.id });
		return deleted.length;
	}
};
