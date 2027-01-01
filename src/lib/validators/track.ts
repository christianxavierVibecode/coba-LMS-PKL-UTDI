import { z } from 'zod';

export const createTrackSchema = z.object({
	schoolId: z.string().uuid().nullable().optional(),
	majorId: z.string().uuid().nullable().optional(),
	title: z.string().trim().min(3, 'Judul track minimal 3 karakter').max(150),
	description: z.string().trim().max(2000).optional().default('')
});

export const updateTrackSchema = z.object({
	majorId: z.string().uuid().nullable().optional(),
	title: z.string().trim().min(3, 'Judul track minimal 3 karakter').max(150),
	description: z.string().trim().max(2000).optional().default('')
});

export const phaseSchema = z.object({
	title: z.string().trim().min(2, 'Judul fase minimal 2 karakter').max(150),
	description: z.string().trim().max(1000).optional().default('')
});

export const materialAttachmentSchema = z.object({
	name: z.string().trim().min(1),
	url: z.string().trim().startsWith('/uploads/', 'URL lampiran tidak valid'),
	size: z.number().optional().default(0)
});

export const videoRecommendationSchema = z.object({
	id: z.string(),
	title: z.string().trim().min(1),
	url: z.string().trim().min(1),
	youtubeId: z.string().trim().min(1),
	duration: z.string().optional(),
	note: z.string().optional()
});

export const materialSchema = z.object({
	title: z.string().trim().min(2, 'Judul materi minimal 2 karakter').max(150),
	content: z.string().optional().default(''),
	attachments: z.array(materialAttachmentSchema).optional().default([]),
	videoRecommendations: z.array(videoRecommendationSchema).optional().default([])
});

export const reorderSchema = z.object({
	ids: z.array(z.string().uuid()).min(1)
});

export const schoolSchema = z.object({
	nama: z.string().trim().min(2, 'Nama sekolah minimal 2 karakter').max(150),
	npsn: z.string().trim().max(20).nullable().optional(),
	kota: z.string().trim().max(100).nullable().optional()
});

export const majorSchema = z.object({
	schoolId: z.string().uuid('Sekolah wajib dipilih'),
	kode: z.string().trim().min(2, 'Kode jurusan minimal 2 karakter').max(20),
	nama: z.string().trim().min(2, 'Nama jurusan minimal 2 karakter').max(120),
	isActive: z.boolean().optional().default(true)
});

export type CreateTrackInput = z.infer<typeof createTrackSchema>;
export type UpdateTrackInput = z.infer<typeof updateTrackSchema>;
export type MaterialInput = z.infer<typeof materialSchema>;
export type SchoolInput = z.infer<typeof schoolSchema>;
export type MajorInput = z.infer<typeof majorSchema>;
