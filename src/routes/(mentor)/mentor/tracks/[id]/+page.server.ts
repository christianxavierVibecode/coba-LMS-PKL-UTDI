import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { requireRole, serviceFail } from '$lib/server/auth/actor';
import { TrackService } from '$lib/server/services/track.service';
import { MajorService } from '$lib/server/services/admin.service';
import { phaseSchema, updateTrackSchema, materialSchema } from '$lib/validators';

export const load: PageServerLoad = async ({ locals, params }) => {
	const actor = requireRole(locals, ['MENTOR']);
	const trackData = await TrackService.getTrackForManagement(actor, params.id);
	const majors = trackData.track.schoolId
		? await MajorService.listBySchool(trackData.track.schoolId, false)
		: [];
	return { trackData, majors };
};

export const actions: Actions = {
	updateTrack: async ({ request, locals, params }) => {
		const actor = requireRole(locals, ['MENTOR']);
		const fd = await request.formData();
		const parsed = updateTrackSchema.safeParse({
			title: fd.get('title')?.toString() ?? '',
			description: fd.get('description')?.toString() ?? '',
			majorId: fd.get('majorId')?.toString() || null
		});
		if (!parsed.success) return fail(400, { error: parsed.error.issues[0]?.message ?? 'Input tidak valid' });
		try {
			await TrackService.updateTrack(actor, params.id, parsed.data);
			return { success: 'Track diperbarui' };
		} catch (err) {
			const { status, message } = serviceFail(err);
			return fail(status, { error: message });
		}
	},

	togglePublish: async ({ request, locals, params }) => {
		const actor = requireRole(locals, ['MENTOR']);
		const fd = await request.formData();
		const publish = fd.get('publish')?.toString() === 'true';
		try {
			await TrackService.setTrackPublished(actor, params.id, publish);
			return { success: publish ? 'Track dipublikasikan' : 'Track disembunyikan' };
		} catch (err) {
			const { status, message } = serviceFail(err);
			return fail(status, { error: message });
		}
	},

	deleteTrack: async ({ locals, params }) => {
		const actor = requireRole(locals, ['MENTOR']);
		try {
			await TrackService.deleteTrack(actor, params.id);
		} catch (err) {
			const { status, message } = serviceFail(err);
			return fail(status, { error: message });
		}
		throw redirect(303, '/mentor/tracks');
	},

	createPhase: async ({ request, locals, params }) => {
		const actor = requireRole(locals, ['MENTOR']);
		const fd = await request.formData();
		const parsed = phaseSchema.safeParse({
			title: fd.get('title')?.toString() ?? '',
			description: fd.get('description')?.toString() ?? ''
		});
		if (!parsed.success) return fail(400, { error: parsed.error.issues[0]?.message ?? 'Input tidak valid' });
		try {
			await TrackService.createPhase(actor, params.id, parsed.data);
			return { success: 'Fase ditambahkan' };
		} catch (err) {
			const { status, message } = serviceFail(err);
			return fail(status, { error: message });
		}
	},

	updatePhase: async ({ request, locals }) => {
		const actor = requireRole(locals, ['MENTOR']);
		const fd = await request.formData();
		const phaseId = fd.get('phaseId')?.toString() ?? '';
		const parsed = phaseSchema.safeParse({
			title: fd.get('title')?.toString() ?? '',
			description: fd.get('description')?.toString() ?? ''
		});
		if (!parsed.success) return fail(400, { error: parsed.error.issues[0]?.message ?? 'Input tidak valid' });
		try {
			await TrackService.updatePhase(actor, phaseId, parsed.data);
			return { success: 'Fase diperbarui' };
		} catch (err) {
			const { status, message } = serviceFail(err);
			return fail(status, { error: message });
		}
	},

	deletePhase: async ({ request, locals }) => {
		const actor = requireRole(locals, ['MENTOR']);
		const fd = await request.formData();
		try {
			await TrackService.deletePhase(actor, fd.get('phaseId')?.toString() ?? '');
			return { success: 'Fase dihapus' };
		} catch (err) {
			const { status, message } = serviceFail(err);
			return fail(status, { error: message });
		}
	},

	reorderPhases: async ({ request, locals, params }) => {
		const actor = requireRole(locals, ['MENTOR']);
		const fd = await request.formData();
		const ids = (fd.get('ids')?.toString() ?? '').split(',').filter(Boolean);
		try {
			await TrackService.reorderPhases(actor, params.id, ids);
			return { success: 'Urutan fase diperbarui' };
		} catch (err) {
			const { status, message } = serviceFail(err);
			return fail(status, { error: message });
		}
	},

	createSubPhase: async ({ request, locals }) => {
		const actor = requireRole(locals, ['MENTOR']);
		const fd = await request.formData();
		const phaseId = fd.get('phaseId')?.toString() ?? '';
		const parsed = phaseSchema.safeParse({
			title: fd.get('title')?.toString() ?? '',
			description: fd.get('description')?.toString() ?? ''
		});
		if (!parsed.success) return fail(400, { error: parsed.error.issues[0]?.message ?? 'Input tidak valid' });
		try {
			await TrackService.createSubPhase(actor, phaseId, parsed.data);
			return { success: 'Sub-fase ditambahkan' };
		} catch (err) {
			const { status, message } = serviceFail(err);
			return fail(status, { error: message });
		}
	},

	updateSubPhase: async ({ request, locals }) => {
		const actor = requireRole(locals, ['MENTOR']);
		const fd = await request.formData();
		const subPhaseId = fd.get('subPhaseId')?.toString() ?? '';
		const parsed = phaseSchema.safeParse({
			title: fd.get('title')?.toString() ?? '',
			description: fd.get('description')?.toString() ?? ''
		});
		if (!parsed.success) return fail(400, { error: parsed.error.issues[0]?.message ?? 'Input tidak valid' });
		try {
			await TrackService.updateSubPhase(actor, subPhaseId, parsed.data);
			return { success: 'Sub-fase diperbarui' };
		} catch (err) {
			const { status, message } = serviceFail(err);
			return fail(status, { error: message });
		}
	},

	deleteSubPhase: async ({ request, locals }) => {
		const actor = requireRole(locals, ['MENTOR']);
		const fd = await request.formData();
		try {
			await TrackService.deleteSubPhase(actor, fd.get('subPhaseId')?.toString() ?? '');
			return { success: 'Sub-fase dihapus' };
		} catch (err) {
			const { status, message } = serviceFail(err);
			return fail(status, { error: message });
		}
	},

	reorderSubPhases: async ({ request, locals }) => {
		const actor = requireRole(locals, ['MENTOR']);
		const fd = await request.formData();
		const ids = (fd.get('ids')?.toString() ?? '').split(',').filter(Boolean);
		const phaseId = fd.get('phaseId')?.toString() ?? '';
		try {
			await TrackService.reorderSubPhases(actor, phaseId, ids);
			return { success: 'Urutan sub-fase diperbarui' };
		} catch (err) {
			const { status, message } = serviceFail(err);
			return fail(status, { error: message });
		}
	},

	reorderMaterials: async ({ request, locals }) => {
		const actor = requireRole(locals, ['MENTOR']);
		const fd = await request.formData();
		const ids = (fd.get('ids')?.toString() ?? '').split(',').filter(Boolean);
		const subPhaseId = fd.get('subPhaseId')?.toString() ?? '';
		try {
			await TrackService.reorderMaterials(actor, subPhaseId, ids);
			return { success: 'Urutan materi diperbarui' };
		} catch (err) {
			const { status, message } = serviceFail(err);
			return fail(status, { error: message });
		}
	},

	createMaterial: async ({ request, locals, params }) => {
		const actor = requireRole(locals, ['MENTOR']);
		const fd = await request.formData();
		const subPhaseId = fd.get('subPhaseId')?.toString() ?? '';
		const parsed = materialSchema.safeParse({ title: fd.get('title')?.toString() ?? '' });
		if (!parsed.success) return fail(400, { error: parsed.error.issues[0]?.message ?? 'Input tidak valid' });
		try {
			const created = await TrackService.createMaterial(actor, subPhaseId, parsed.data);
			throw redirect(303, `/mentor/tracks/${params.id}/materials/${created.id}`);
		} catch (err: any) {
			if (err?.status === 303 || err?.location) throw err;
			const { status, message } = serviceFail(err);
			return fail(status, { error: message });
		}
	},

	deleteMaterial: async ({ request, locals }) => {
		const actor = requireRole(locals, ['MENTOR']);
		const fd = await request.formData();
		try {
			await TrackService.deleteMaterial(actor, fd.get('materialId')?.toString() ?? '');
			return { success: 'Materi dihapus' };
		} catch (err) {
			const { status, message } = serviceFail(err);
			return fail(status, { error: message });
		}
	}
};
