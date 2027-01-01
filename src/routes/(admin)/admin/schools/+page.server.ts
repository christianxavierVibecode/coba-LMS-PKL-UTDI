import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { requireRole, serviceFail } from '$lib/server/auth/actor';
import { SchoolService } from '$lib/server/services/admin.service';
import { schoolSchema } from '$lib/validators';

export const load: PageServerLoad = async ({ locals }) => {
	const actor = requireRole(locals, ['ADMIN']);
	const schools = await SchoolService.listForAdmin(actor);
	return { schools, isPlatformAdmin: !actor.schoolId };
};

function parseSchool(fd: FormData) {
	return schoolSchema.safeParse({
		nama: fd.get('nama')?.toString() ?? '',
		npsn: fd.get('npsn')?.toString() || null,
		kota: fd.get('kota')?.toString() || null
	});
}

export const actions: Actions = {
	create: async ({ request, locals }) => {
		const actor = requireRole(locals, ['ADMIN']);
		const parsed = parseSchool(await request.formData());
		if (!parsed.success) return fail(400, { error: parsed.error.issues[0]?.message ?? 'Input tidak valid' });
		try {
			await SchoolService.create(actor, parsed.data);
			return { success: 'Sekolah ditambahkan' };
		} catch (err) {
			const { status, message } = serviceFail(err);
			return fail(status, { error: message });
		}
	},

	update: async ({ request, locals }) => {
		const actor = requireRole(locals, ['ADMIN']);
		const fd = await request.formData();
		const id = fd.get('id')?.toString() ?? '';
		const parsed = parseSchool(fd);
		if (!parsed.success) return fail(400, { error: parsed.error.issues[0]?.message ?? 'Input tidak valid' });
		try {
			await SchoolService.update(actor, id, parsed.data);
			return { success: 'Sekolah diperbarui' };
		} catch (err) {
			const { status, message } = serviceFail(err);
			return fail(status, { error: message });
		}
	}
};
