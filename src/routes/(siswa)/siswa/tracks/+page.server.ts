import type { PageServerLoad } from './$types';
import { requireRole } from '$lib/server/auth/actor';
import { TrackService } from '$lib/server/services/track.service';

export const load: PageServerLoad = async ({ locals, url }) => {
	const actor = requireRole(locals, ['SISWA']);
	const profile = await TrackService.getStudentScope(actor.id);
	const q = url.searchParams.get('q')?.trim() || '';
	const page = Number(url.searchParams.get('page') || '1') || 1;

	if (!profile) {
		return { profile: null, items: [], total: 0, page: 1, pageSize: 9, totalPages: 1, q };
	}

	const list = await TrackService.listPublishedTracks({
		schoolId: profile.schoolId ?? undefined,
		majorScope: { majorId: profile.majorId },
		search: q || undefined,
		page,
		pageSize: 9
	});
	return { profile, ...list, q };
};
