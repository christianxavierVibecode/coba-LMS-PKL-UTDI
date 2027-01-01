import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { requireRole } from '$lib/server/auth/actor';
import { ProfileService } from '$lib/server/services/profile.service';

export const load: PageServerLoad = async ({ locals }) => {
	const actor = requireRole(locals, ['MENTOR']);
	const profile = await ProfileService.getProfile(actor.id);
	if (!profile) {
		throw new Error('Profil tidak ditemukan');
	}
	return { profile };
};

export const actions: Actions = {
	default: async ({ request, locals }) => {
		const actor = requireRole(locals, ['MENTOR']);
		const fd = await request.formData();
		const nama = fd.get('nama')?.toString().trim() ?? '';
		const newPassword = fd.get('newPassword')?.toString() ?? '';

		if (nama.length < 2) {
			return fail(400, { error: 'Nama lengkap minimal 2 karakter.' });
		}
		if (newPassword && newPassword.trim().length < 6) {
			return fail(400, { error: 'Password baru minimal 6 karakter.' });
		}

		await ProfileService.updateProfile(actor.id, actor.role, { nama, newPassword });
		return { success: true };
	}
};
