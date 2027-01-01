import fs from 'fs';
import path from 'path';
import { compressImageBuffer } from './compressor';

export interface UploadResult {
	url: string;
	key: string;
	storageType: 'local';
	originalSize?: number;
	compressedSize?: number;
	savedPercentage?: number;
}

const ALLOWED_IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);
const ALLOWED_DOC_EXTENSIONS = new Set([
	'.pdf',
	'.doc',
	'.docx',
	'.xls',
	'.xlsx',
	'.ppt',
	'.pptx',
	'.txt',
	'.md',
	'.csv',
	'.rtf',
	'.pkt',
	'.gns3',
	'.pcap',
	'.pcapng',
	'.json',
	'.yaml',
	'.yml',
	'.conf',
	'.cfg',
	'.log',
	'.zip',
	'.rar',
	'.7z',
	'.tar',
	'.gz'
]);
const DANGEROUS_EXTENSIONS = new Set([
	'.php',
	'.phtml',
	'.php3',
	'.php4',
	'.php5',
	'.phps',
	'.phar',
	'.exe',
	'.sh',
	'.bat',
	'.cmd',
	'.js',
	'.jsx',
	'.ts',
	'.tsx',
	'.html',
	'.htm',
	'.xhtml',
	'.pl',
	'.py',
	'.rb',
	'.cgi',
	'.dll',
	'.so',
	'.vbs',
	'.scr',
	'.svg'
]);
const ALLOWED_FOLDERS = new Set(['materials', 'attachments']);

export function sanitizeFolder(folder: string): string {
	if (!folder) return 'materials';
	const base = path.basename(folder).toLowerCase().trim();
	return ALLOWED_FOLDERS.has(base) ? base : 'materials';
}

export function checkMagicBytes(buffer: Buffer, ext: string): boolean {
	if (buffer.length < 4) return false;
	switch (ext) {
		case '.jpg':
		case '.jpeg':
			return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
		case '.png':
			return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
		case '.gif':
			return buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46;
		case '.webp':
			return buffer.toString('utf8', 0, 4) === 'RIFF' && buffer.toString('utf8', 8, 12) === 'WEBP';
		case '.pdf':
			return buffer.toString('utf8', 0, 4) === '%PDF';
		default:
			return true;
	}
}

export function validateFile(
	file: File,
	folder: string
): { valid: boolean; error?: string; ext: string; safeFolder: string } {
	if (!file || !(file instanceof File) || file.size === 0) {
		return {
			valid: false,
			error: 'File tidak valid atau kosong',
			ext: '',
			safeFolder: 'materials'
		};
	}
	const safeFolder = sanitizeFolder(folder);
	const ext = path
		.extname(file.name || '')
		.toLowerCase()
		.trim();
	if (!ext || DANGEROUS_EXTENSIONS.has(ext)) {
		return {
			valid: false,
			error: 'Tipe file terlarang atau berpotensi bahaya',
			ext: '',
			safeFolder
		};
	}
	const isImg = ALLOWED_IMAGE_EXTENSIONS.has(ext);
	const isDoc = ALLOWED_DOC_EXTENSIONS.has(ext);
	if (!isImg && !isDoc) {
		return {
			valid: false,
			error: 'Format ekstensi file tidak didukung oleh sistem',
			ext,
			safeFolder
		};
	}
	const maxMB = 10;
	if (file.size > maxMB * 1024 * 1024) {
		return {
			valid: false,
			error: `Ukuran file melebihi batas maksimal ${maxMB} MB`,
			ext,
			safeFolder
		};
	}
	return { valid: true, ext, safeFolder };
}

function uploadsRoot(): string {
	return process.env.UPLOADS_DIR || path.join(process.cwd(), 'uploads');
}

export async function uploadFile(file: File, folder: string = 'materials'): Promise<UploadResult> {
	const validation = validateFile(file, folder);
	if (!validation.valid) throw new Error(validation.error || 'File tidak valid');

	const bytes = await file.arrayBuffer();
	const initialBuffer = Buffer.from(bytes);
	if (!checkMagicBytes(initialBuffer, validation.ext)) {
		throw new Error('Isi file tidak cocok dengan ekstensi file yang diunggah');
	}

	const compressionResult = await compressImageBuffer(
		initialBuffer,
		validation.ext,
		validation.safeFolder
	);
	const safeName = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}${compressionResult.ext}`;
	const targetDir = path.join(uploadsRoot(), validation.safeFolder);
	fs.mkdirSync(targetDir, { recursive: true });
	fs.writeFileSync(path.join(targetDir, safeName), compressionResult.buffer);

	return {
		url: `/uploads/${validation.safeFolder}/${safeName}`,
		key: `${validation.safeFolder}/${safeName}`,
		storageType: 'local',
		originalSize: compressionResult.originalSize,
		compressedSize: compressionResult.compressedSize,
		savedPercentage: compressionResult.savedPercentage
	};
}

export async function deleteFile(urlOrKey: string): Promise<boolean> {
	if (!urlOrKey || !urlOrKey.startsWith('/uploads/')) return false;
	const relative = urlOrKey.replace('/uploads/', '');
	const safeRelative = path.normalize(relative).replace(/^(\.\.[/\\])+/, '');
	const filePath = path.join(uploadsRoot(), safeRelative);
	if (!fs.existsSync(filePath)) return false;
	try {
		fs.unlinkSync(filePath);
		return true;
	} catch (err) {
		console.error('Failed to delete local file:', err);
		return false;
	}
}
