import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { requireRole, serviceFail } from '$lib/server/auth/actor';
import { TrackService } from '$lib/server/services/track.service';
import { materialSchema } from '$lib/validators';

export const load: PageServerLoad = async ({ locals, params, url }) => {
	const actor = requireRole(locals, ['MENTOR']);
	const trackData = await TrackService.getTrackForManagement(actor, params.id);
	const isNew = params.materialId === 'new';
	let subPhase: any = null;
	let material: any = null;

	for (const phase of trackData.phases) {
		for (const sub of phase.subPhases) {
			if (isNew) {
				if (sub.id === url.searchParams.get('subPhaseId')) {
					subPhase = sub;
				}
			} else {
				const found = sub.materials.find((m: any) => m.id === params.materialId);
				if (found) {
					subPhase = sub;
					material = found;
				}
			}
		}
	}

	if (!subPhase) throw error(404, 'Sub-fase atau materi tidak ditemukan');
	if (!isNew && !material) throw error(404, 'Materi tidak ditemukan');

	return {
		trackData,
		subPhase: { id: subPhase.id, title: subPhase.title },
		material,
		isNew
	};
};

export const actions: Actions = {
	save: async ({ request, locals, params }) => {
		const actor = requireRole(locals, ['MENTOR']);
		const fd = await request.formData();
		const parseArray = (key: string) => {
			try {
				const val = JSON.parse(fd.get(key)?.toString() || '[]');
				return Array.isArray(val) ? val : [];
			} catch {
				return [];
			}
		};
		const parsed = materialSchema.safeParse({
			title: fd.get('title')?.toString() ?? '',
			content: fd.get('content')?.toString() ?? '',
			attachments: parseArray('attachmentsJson'),
			videoRecommendations: parseArray('videosJson')
		});
		if (!parsed.success) {
			return fail(400, { error: parsed.error.issues[0]?.message ?? 'Input tidak valid' });
		}
		try {
			if (params.materialId === 'new') {
				const subPhaseId = fd.get('subPhaseId')?.toString() ?? '';
				const created = await TrackService.createMaterial(actor, subPhaseId, parsed.data);
				throw redirect(303, `/mentor/tracks/${params.id}/materials/${created.id}`);
			}
			await TrackService.updateMaterial(actor, params.materialId, parsed.data);
			return { success: 'Materi disimpan' };
		} catch (err: any) {
			if (err?.status === 303 || err?.location) throw err;
			const { status, message } = serviceFail(err);
			return fail(status, { error: message });
		}
	}
};
