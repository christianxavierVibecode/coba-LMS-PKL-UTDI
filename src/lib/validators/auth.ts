import { z } from 'zod';

export const loginSchema = z.object({
	email: z.string().trim().email('Format email tidak valid'),
	password: z.string().min(6, 'Password minimal 6 karakter')
});

export const userCreateSchema = z.object({
	email: z.string().trim().email('Format email tidak valid'),
	nama: z.string().trim().min(2, 'Nama minimal 2 karakter').max(120),
	role: z.enum(['ADMIN', 'MENTOR', 'SISWA']),
	schoolId: z.string().uuid().nullable().optional(),
	nim: z.string().trim().max(30).nullable().optional(),
	password: z.string().min(6, 'Password minimal 6 karakter'),
	majorId: z.string().uuid().nullable().optional(),
	kelas: z.string().trim().max(40).nullable().optional(),
	nisn: z.string().trim().max(30).nullable().optional(),
	jenisKelamin: z.enum(['Laki-laki', 'Perempuan']).nullable().optional()
});

export const userUpdateSchema = z.object({
	nama: z.string().trim().min(2, 'Nama minimal 2 karakter').max(120),
	role: z.enum(['ADMIN', 'MENTOR', 'SISWA']),
	schoolId: z.string().uuid().nullable().optional(),
	nim: z.string().trim().max(30).nullable().optional(),
	isActive: z.boolean().optional(),
	password: z.string().min(6, 'Password minimal 6 karakter').optional().or(z.literal('')),
	majorId: z.string().uuid().nullable().optional(),
	kelas: z.string().trim().max(40).nullable().optional(),
	nisn: z.string().trim().max(30).nullable().optional(),
	jenisKelamin: z.enum(['Laki-laki', 'Perempuan']).nullable().optional()
});

export type LoginInput = z.infer<typeof loginSchema>;
export type UserCreateInput = z.infer<typeof userCreateSchema>;
export type UserUpdateInput = z.infer<typeof userUpdateSchema>;
