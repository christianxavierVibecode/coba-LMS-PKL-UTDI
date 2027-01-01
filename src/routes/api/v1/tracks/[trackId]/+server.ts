import { z } from 'zod';
import { json } from '@sveltejs/kit';
import { apiError, apiOptions, apiRoute } from '$lib/server/api/http';
import { requireApiUser } from '$lib/server/api/auth';
import { TrackService } from '$lib/server/services/track.service';

const paramsSchema = z.object({ trackId: z.string().uuid() });

export const GET = apiRoute(async (event) => {
	const params = paramsSchema.safeParse(await event.params);
	if (!params.success) return apiError(400, 'VALIDATION_ERROR', 'ID track tidak valid.');

	const { user } = await requireApiUser(event, ['ADMIN', 'MENTOR']);
	const track = await TrackService.getTrackForApi(params.data.trackId, user);
	if (!track) return apiError(404, 'NOT_FOUND', 'Track tidak ditemukan.');
	return json(track);
});

export const OPTIONS = apiOptions;
