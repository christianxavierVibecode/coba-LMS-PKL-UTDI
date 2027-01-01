import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { requireRole, serviceFail } from '$lib/server/auth/actor';
import { UserAdminService } from '$lib/server/services/admin.service';
import { userCreateSchema, userUpdateSchema } from '$lib/validators';

export const load: PageServerLoad = async ({ locals, url }) => {
	const actor = requireRole(locals, ['ADMIN']);
	const page = Number(url.searchParams.get('page') || '1') || 1;
	const roleParam = url.searchParams.get('role');
	const role = roleParam === 'ADMIN' || roleParam === 'MENTOR' ? roleParam : undefined;
	const q = url.searchParams.get('q')?.trim() || '';

	const list = await UserAdminService.list(actor, {
		role,
		search: q || undefined,
		page,
		pageSize: 12
	});
	return {
		...list,
		filters: { role: role ?? '', q }
	};
};

export const actions: Actions = {
	create: async ({ request, locals }) => {
		const actor = requireRole(locals, ['ADMIN']);
		const fd = await request.formData();
		const parsed = userCreateSchema.safeParse({
			email: fd.get('email')?.toString() ?? '',
			nama: fd.get('nama')?.toString() ?? '',
			role: fd.get('role')?.toString() ?? '',
			password: fd.get('password')?.toString() ?? ''
		});
		if (!parsed.success)
			return fail(400, { error: parsed.error.issues[0]?.message ?? 'Input tidak valid' });
		try {
			await UserAdminService.create(actor, parsed.data);
			return { success: 'Pengguna ditambahkan' };
		} catch (err) {
			const { status, message } = serviceFail(err);
			return fail(status, { error: message });
		}
	},

	update: async ({ request, locals }) => {
		const actor = requireRole(locals, ['ADMIN']);
		const fd = await request.formData();
		const userId = fd.get('userId')?.toString() ?? '';
		const passwordRaw = fd.get('password')?.toString() ?? '';
		const parsed = userUpdateSchema.safeParse({
			nama: fd.get('nama')?.toString() ?? '',
			role: fd.get('role')?.toString() ?? '',
			isActive: fd.get('isActive')?.toString() !== 'false',
			password: passwordRaw || undefined
		});
		if (!parsed.success)
			return fail(400, { error: parsed.error.issues[0]?.message ?? 'Input tidak valid' });
		try {
			await UserAdminService.update(actor, userId, parsed.data);
			return { success: 'Pengguna diperbarui' };
		} catch (err) {
			const { status, message } = serviceFail(err);
			return fail(status, { error: message });
		}
	},

	deactivate: async ({ request, locals }) => {
		const actor = requireRole(locals, ['ADMIN']);
		const fd = await request.formData();
		const userId = fd.get('userId')?.toString() ?? '';
		try {
			await UserAdminService.deactivate(actor, userId);
			return { success: 'Akun dinonaktifkan' };
		} catch (err) {
			const { status, message } = serviceFail(err);
			return fail(status, { error: message });
		}
	},

	reactivate: async ({ request, locals }) => {
		const actor = requireRole(locals, ['ADMIN']);
		const fd = await request.formData();
		const userId = fd.get('userId')?.toString() ?? '';
		try {
			await UserAdminService.reactivate(actor, userId);
			return { success: 'Akun diaktifkan kembali' };
		} catch (err) {
			const { status, message } = serviceFail(err);
			return fail(status, { error: message });
		}
	}
};
