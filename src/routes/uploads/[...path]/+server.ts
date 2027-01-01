import { error, type RequestHandler } from '@sveltejs/kit';
import fs from 'fs';
import path from 'path';

const MIME: Record<string, string> = {
	'.pdf': 'application/pdf',
	'.png': 'image/png',
	'.jpg': 'image/jpeg',
	'.jpeg': 'image/jpeg',
	'.gif': 'image/gif',
	'.webp': 'image/webp',
	'.svg': 'image/svg+xml',
	'.txt': 'text/plain; charset=utf-8',
	'.md': 'text/markdown; charset=utf-8',
	'.json': 'application/json',
	'.zip': 'application/zip',
	'.mp4': 'video/mp4'
};

export const GET: RequestHandler = async ({ params }) => {
	const relative = params.path ?? '';
	if (!relative) throw error(404, 'File tidak ditemukan');
	const root = process.env.UPLOADS_DIR || path.join(process.cwd(), 'uploads');
	const filePath = path.resolve(root, relative);
	if (!filePath.startsWith(path.resolve(root) + path.sep)) throw error(403, 'Akses ditolak');
	if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile())
		throw error(404, 'File tidak ditemukan');

	const buffer = fs.readFileSync(filePath);
	const ext = path.extname(filePath).toLowerCase();
	return new Response(new Uint8Array(buffer), {
		headers: {
			'Content-Type': MIME[ext] || 'application/octet-stream',
			'Content-Disposition': `inline; filename="${path.basename(filePath).replace(/"/g, '')}"`,
			'Cache-Control': 'public, max-age=86400',
			'X-Content-Type-Options': 'nosniff'
		}
	});
};
