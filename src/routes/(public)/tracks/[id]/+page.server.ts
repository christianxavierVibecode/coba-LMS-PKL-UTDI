import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { TrackService, type Actor } from '$lib/server/services/track.service';

export const load: PageServerLoad = async ({ params, locals }) => {
	const viewer =
		locals.user?.role === 'SISWA'
			? ({
					id: locals.user.id,
					role: locals.user.role,
					schoolId: locals.user.schoolId ?? null
				} as Actor)
			: null;
	const trackData = await TrackService.getPublishedTrack(params.id, viewer);
	if (!trackData) throw error(404, 'Track tidak ditemukan');
	return { trackData };
};
