import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { requireRole, serviceFail } from '$lib/server/auth/actor';
import { TrackService } from '$lib/server/services/track.service';
import { createTrackSchema } from '$lib/validators';

export const load: PageServerLoad = async ({ locals, url }) => {
	const actor = requireRole(locals, ['MENTOR']);
	const page = Number(url.searchParams.get('page') || '1') || 1;
	const q = url.searchParams.get('q')?.trim() || '';
	const status = (url.searchParams.get('status') || 'all') as 'all' | 'published' | 'draft';

	const list = await TrackService.listTracksForManagement(actor, {
		search: q || undefined,
		published: status,
		page,
		pageSize: 9
	});

	return { ...list, filters: { q, status } };
};

export const actions: Actions = {
	create: async ({ request, locals }) => {
		const actor = requireRole(locals, ['MENTOR']);
		const fd = await request.formData();
		const parsed = createTrackSchema.safeParse({
			title: fd.get('title')?.toString() ?? '',
			description: fd.get('description')?.toString() ?? ''
		});
		if (!parsed.success) {
			return fail(400, { error: parsed.error.issues[0]?.message ?? 'Input tidak valid' });
		}
		try {
			await TrackService.createTrack(actor, parsed.data);
			return { success: 'Track berhasil dibuat' };
		} catch (err) {
			const { status, message } = serviceFail(err);
			return fail(status, { error: message });
		}
	},

	togglePublish: async ({ request, locals }) => {
		const actor = requireRole(locals, ['MENTOR']);
		const fd = await request.formData();
		const trackId = fd.get('trackId')?.toString() ?? '';
		const publish = fd.get('publish')?.toString() === 'true';
		try {
			await TrackService.setTrackPublished(actor, trackId, publish);
			return { success: publish ? 'Track dipublikasikan' : 'Track disembunyikan' };
		} catch (err) {
			const { status, message } = serviceFail(err);
			return fail(status, { error: message });
		}
	},

	delete: async ({ request, locals }) => {
		const actor = requireRole(locals, ['MENTOR']);
		const fd = await request.formData();
		const trackId = fd.get('trackId')?.toString() ?? '';
		try {
			await TrackService.deleteTrack(actor, trackId);
			return { success: 'Track dihapus' };
		} catch (err) {
			const { status, message } = serviceFail(err);
			return fail(status, { error: message });
		}
	}
};
