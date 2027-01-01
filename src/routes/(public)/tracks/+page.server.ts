import type { PageServerLoad } from './$types';
import { TrackService } from '$lib/server/services/track.service';

export const load: PageServerLoad = async ({ url }) => {
	const q = url.searchParams.get('q')?.trim() || '';
	const page = Number(url.searchParams.get('page') || '1') || 1;
	const data = await TrackService.listPublishedTracks({
		search: q || undefined,
		page,
		pageSize: 9
	});
	return { ...data, q };
};
