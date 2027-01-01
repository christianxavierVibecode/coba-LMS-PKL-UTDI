import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { requireRole } from '$lib/server/auth/actor';
import { TrackService } from '$lib/server/services/track.service';

export const load: PageServerLoad = async ({ locals, params }) => {
	const actor = requireRole(locals, ['SISWA']);
	const trackData = await TrackService.getPublishedTrack(params.id, actor);
	if (!trackData) throw error(404, 'Track pembelajaran tidak ditemukan');
	return { trackData };
};
