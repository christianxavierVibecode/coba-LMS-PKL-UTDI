import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { requireRole, serviceFail } from '$lib/server/auth/actor';
import { MajorService, SchoolService } from '$lib/server/services/admin.service';
import { majorSchema } from '$lib/validators';

export const load: PageServerLoad = async ({ locals, url }) => {
	const actor = requireRole(locals, ['ADMIN']);
	const schoolId = url.searchParams.get('schoolId') || undefined;
	const [majors, schools] = await Promise.all([
		MajorService.listForAdmin(actor, schoolId),
		SchoolService.listForAdmin(actor)
	]);
	return { majors, schools, filterSchoolId: schoolId ?? '', isPlatformAdmin: !actor.schoolId };
};

function parseMajor(fd: FormData) {
	return majorSchema.safeParse({
		schoolId: fd.get('schoolId')?.toString() ?? '',
		kode: fd.get('kode')?.toString() ?? '',
		nama: fd.get('nama')?.toString() ?? '',
		isActive: fd.get('isActive')?.toString() !== 'false'
	});
}

export const actions: Actions = {
	create: async ({ request, locals }) => {
		const actor = requireRole(locals, ['ADMIN']);
		const parsed = parseMajor(await request.formData());
		if (!parsed.success) return fail(400, { error: parsed.error.issues[0]?.message ?? 'Input tidak valid' });
		try {
			await MajorService.create(actor, parsed.data);
			return { success: 'Jurusan ditambahkan' };
		} catch (err) {
			const { status, message } = serviceFail(err);
			return fail(status, { error: message });
		}
	},

	update: async ({ request, locals }) => {
		const actor = requireRole(locals, ['ADMIN']);
		const fd = await request.formData();
		const id = fd.get('id')?.toString() ?? '';
		const parsed = parseMajor(fd);
		if (!parsed.success) return fail(400, { error: parsed.error.issues[0]?.message ?? 'Input tidak valid' });
		try {
			await MajorService.update(actor, id, parsed.data);
			return { success: 'Jurusan diperbarui' };
		} catch (err) {
			const { status, message } = serviceFail(err);
			return fail(status, { error: message });
		}
	}
};
