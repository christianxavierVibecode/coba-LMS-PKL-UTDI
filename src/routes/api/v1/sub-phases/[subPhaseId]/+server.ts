import { z } from 'zod';
import { json } from '@sveltejs/kit';
import { apiError, apiOptions, apiRoute } from '$lib/server/api/http';
import { requireApiUser } from '$lib/server/api/auth';
import { TrackService } from '$lib/server/services/track.service';

const paramsSchema = z.object({ subPhaseId: z.string().uuid() });

export const GET = apiRoute(async (event) => {
	const params = paramsSchema.safeParse(await event.params);
	if (!params.success) return apiError(400, 'VALIDATION_ERROR', 'ID sub-fase tidak valid.');

	const { user } = await requireApiUser(event, ['ADMIN', 'MENTOR']);
	const result = await TrackService.getSubPhaseForApi(params.data.subPhaseId, user);
	if (!result) return apiError(404, 'NOT_FOUND', 'Sub-fase tidak ditemukan.');
	return json(result);
});

export const OPTIONS = apiOptions;
