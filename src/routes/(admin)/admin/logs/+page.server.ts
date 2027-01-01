import type { PageServerLoad } from './$types';
import { requireRole } from '$lib/server/auth/actor';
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
