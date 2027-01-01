import { json, type RequestHandler } from '@sveltejs/kit';
import { deleteFile } from '$lib/server/storage/r2';

export const POST: RequestHandler = async ({ request, locals }) => {
	if (!locals.user) return json({ error: 'Unauthorized' }, { status: 401 });
	if (locals.user.role !== 'ADMIN' && locals.user.role !== 'MENTOR') {
		return json({ error: 'Akses ditolak' }, { status: 403 });
	}
	try {
		const body = await request.json();
		const url = typeof body?.url === 'string' ? body.url : '';
		const deleted = await deleteFile(url);
		return json({ deleted });
	} catch {
		return json({ error: 'Gagal menghapus file' }, { status: 400 });
	}
};
