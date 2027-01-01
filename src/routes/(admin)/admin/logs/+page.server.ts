import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { requireRole, serviceFail } from '$lib/server/auth/actor';
import { AuditLogService } from '$lib/server/services/audit-log.service';

export const load: PageServerLoad = async ({ locals, url }) => {
	requireRole(locals, ['ADMIN']);
	const page = Number(url.searchParams.get('page') || '1') || 1;
	const action = url.searchParams.get('action') || undefined;
	const entity = url.searchParams.get('entity') || undefined;
	const search = url.searchParams.get('q')?.trim() || undefined;
	const from = url.searchParams.get('from') || undefined;
	const to = url.searchParams.get('to') || undefined;

	const list = await AuditLogService.list({
		action,
		targetEntity: entity,
		search,
		from,
		to,
		page,
		pageSize: 20
	});
	return {
		...list,
		filters: {
			action: action ?? '',
			entity: entity ?? '',
			q: search ?? '',
			from: from ?? '',
			to: to ?? ''
		}
	};
};

export const actions: Actions = {
	purge: async ({ request, locals }) => {
		const actor = requireRole(locals, ['ADMIN']);
		const user = locals.user;
		if (!user) return fail(401, { error: 'Unauthorized' });

		const fd = await request.formData();
		const days = Number(fd.get('days'));
		if (![15, 30, 60, 90].includes(days)) {
			return fail(400, { error: 'Retensi tidak valid' });
		}

		try {
			const deletedCount = await AuditLogService.deleteOlderThan(days);
			await AuditLogService.logAction({
				actorId: actor.id,
				actorName: user.nama,
				actorEmail: user.email,
				action: 'LOG_RETENTION_DELETE',
				targetEntity: 'audit_logs',
				metadata: { days, deletedCount }
			});
			return { success: `${deletedCount} log lebih dari ${days} hari berhasil dihapus.` };
		} catch (err) {
			const { status, message } = serviceFail(err);
			return fail(status, { error: message });
		}
	}
};
