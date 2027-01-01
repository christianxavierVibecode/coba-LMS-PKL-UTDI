import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { TrackService, type Actor } from '$lib/server/services/track.service';

export const load: PageServerLoad = async ({ params, locals }) => {
	const trackData = await TrackService.getPublishedTrack(params.id, null);
	if (!trackData) throw error(404, 'Track tidak ditemukan');
	return { trackData };
};
