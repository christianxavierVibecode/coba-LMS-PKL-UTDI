import { json } from '@sveltejs/kit';
import { apiOptions, apiRoute } from '$lib/server/api/http';
import { publicApiUser, requireApiUser } from '$lib/server/api/auth';

export const GET = apiRoute(async (event) => {
	const { user } = await requireApiUser(event, ['ADMIN', 'MENTOR']);
	return json({ user: publicApiUser(user) });
});

export const OPTIONS = apiOptions;
