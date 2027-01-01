import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { requireRole, serviceFail } from '$lib/server/auth/actor';
import { UserAdminService, SchoolService, MajorService } from '$lib/server/services/admin.service';
import { userCreateSchema, userUpdateSchema } from '$lib/validators';

export const load: PageServerLoad = async ({ locals, url }) => {
	const actor = requireRole(locals, ['ADMIN']);
	const page = Number(url.searchParams.get('page') || '1') || 1;
	const roleParam = url.searchParams.get('role');
	const role = roleParam === 'ADMIN' || roleParam === 'MENTOR' || roleParam === 'SISWA' ? roleParam : undefined;
	const schoolId = url.searchParams.get('schoolId') || undefined;
	const q = url.searchParams.get('q')?.trim() || '';

	const [list, schools, majors] = await Promise.all([
		UserAdminService.list(actor, { role, schoolId, search: q || undefined, page, pageSize: 12 }),
		SchoolService.listForAdmin(actor),
		MajorService.listForAdmin(actor)
	]);
	return {
		...list,
		schools,
		majors,
		isPlatformAdmin: !actor.schoolId,
		filters: { role: role ?? '', schoolId: schoolId ?? '', q }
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
			schoolId: fd.get('schoolId')?.toString() || null,
			nim: fd.get('nim')?.toString() || null,
			password: fd.get('password')?.toString() ?? '',
			majorId: fd.get('majorId')?.toString() || null,
			kelas: fd.get('kelas')?.toString() || null,
			nisn: fd.get('nisn')?.toString() || null,
			jenisKelamin: fd.get('jenisKelamin')?.toString() || null
		});
		if (!parsed.success) return fail(400, { error: parsed.error.issues[0]?.message ?? 'Input tidak valid' });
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
			schoolId: fd.get('schoolId')?.toString() || null,
			nim: fd.get('nim')?.toString() || null,
			isActive: fd.get('isActive')?.toString() !== 'false',
			password: passwordRaw || undefined,
			majorId: fd.get('majorId')?.toString() || null,
			kelas: fd.get('kelas')?.toString() || null,
			nisn: fd.get('nisn')?.toString() || null,
			jenisKelamin: fd.get('jenisKelamin')?.toString() || null
		});
		if (!parsed.success) return fail(400, { error: parsed.error.issues[0]?.message ?? 'Input tidak valid' });
		try {
			await UserAdminService.update(actor, userId, parsed.data);
			return { success: 'Pengguna diperbarui' };
		} catch (err) {
			const { status, message } = serviceFail(err);
			return fail(status, { error: message });
		}
	}
};
