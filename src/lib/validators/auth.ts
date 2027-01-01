import { z } from 'zod';

export const loginSchema = z.object({
	email: z.string().trim().email('Format email tidak valid'),
	password: z.string().min(6, 'Password minimal 6 karakter')
});

export const userCreateSchema = z.object({
	email: z.string().trim().email('Format email tidak valid'),
	nama: z.string().trim().min(2, 'Nama minimal 2 karakter').max(120),
	role: z.enum(['ADMIN', 'MENTOR']),
	password: z.string().min(6, 'Password minimal 6 karakter')
});

export const userUpdateSchema = z.object({
	nama: z.string().trim().min(2, 'Nama minimal 2 karakter').max(120),
	role: z.enum(['ADMIN', 'MENTOR']),
	isActive: z.boolean().optional(),
	password: z.string().min(6, 'Password minimal 6 karakter').optional().or(z.literal(''))
});

export type LoginInput = z.infer<typeof loginSchema>;
export type UserCreateInput = z.infer<typeof userCreateSchema>;
export type UserUpdateInput = z.infer<typeof userUpdateSchema>;
