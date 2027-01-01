import { json } from '@sveltejs/kit';
import { apiOptions, apiRoute } from '$lib/server/api/http';
import { requireApiUser } from '$lib/server/api/auth';
import { TrackService } from '$lib/server/services/track.service';

export const GET = apiRoute(async (event) => {
	const { user } = await requireApiUser(event, ['ADMIN', 'MENTOR']);
	const url = new URL(event.request.url);

	const rawPage = Number(url.searchParams.get('page') ?? '1');
	const rawPageSize = Number(url.searchParams.get('pageSize') ?? '20');
	const page = Number.isFinite(rawPage) && rawPage > 0 ? Math.floor(rawPage) : 1;
	const pageSize =
		Number.isFinite(rawPageSize) && rawPageSize > 0 ? Math.min(100, Math.floor(rawPageSize)) : 20;

	const q = (url.searchParams.get('q') ?? '').trim();
	if (q.length > 100) {
		return new Response(
			JSON.stringify({
				error: { code: 'VALIDATION_ERROR', message: 'Panjang pencarian maksimal 100 karakter.' }
			}),
			{
				status: 400,
				headers: { 'content-type': 'application/json' }
			}
		);
	}

	const includeDrafts = url.searchParams.get('includeDrafts') === 'true';
	const result = await TrackService.listTracksForApi(user, {
		q: q || undefined,
		page,
		pageSize,
		includeDrafts
	});

	return json({
		data: result.items,
		meta: { page, pageSize, total: result.total, totalPages: result.totalPages }
	});
});

export const OPTIONS = apiOptions;
