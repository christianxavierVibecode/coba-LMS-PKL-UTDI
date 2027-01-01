import { json, type RequestHandler } from '@sveltejs/kit';
import { uploadFile } from '$lib/server/storage/r2';
import { uploadRateLimiter } from '$lib/server/utils/rate-limiter';

export const POST: RequestHandler = async ({ request, locals }) => {
	if (!locals.user) return json({ error: 'Unauthorized' }, { status: 401 });
	if (locals.user.role !== 'ADMIN' && locals.user.role !== 'MENTOR') {
		return json({ error: 'Akses ditolak' }, { status: 403 });
	}

	const rateLimit = uploadRateLimiter.check(`upload_${locals.user.id}`, 10, 60000);
	if (!rateLimit.allowed) {
		return json(
			{
				error: `Batas upload tercapai. Silakan tunggu ${Math.ceil(rateLimit.resetInMs / 1000)} detik.`
			},
			{ status: 429 }
		);
	}

	try {
		const formData = await request.formData();
		const file = formData.get('file') as File | null;
		const folder = (formData.get('folder') as string) || 'materials';
		if (!file) return json({ error: 'File wajib diunggah' }, { status: 400 });

		const result = await uploadFile(file, folder);
		return json({
			url: result.url,
			key: result.key,
			name: file.name,
			size: result.compressedSize ?? file.size
		});
	} catch (err: any) {
		return json({ error: err?.message || 'Gagal mengunggah file' }, { status: 400 });
	}
};
