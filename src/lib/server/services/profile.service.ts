import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { studentProfiles, users } from '$lib/server/db/schema';

export interface UpdateProfileInput {
	nama: string;
	newPassword?: string;
	kelas?: string;
	jenisKelamin?: 'Laki-laki' | 'Perempuan' | null;
}

export class ProfileService {
	static async getProfile(userId: string) {
		const [user] = await db
			.select({
				id: users.id,
				nama: users.nama,
				email: users.email,
				role: users.role
			})
			.from(users)
			.where(eq(users.id, userId))
			.limit(1);

		if (!user) return null;

		let studentProfile: { kelas: string | null; jenisKelamin: string | null } | null = null;

		return { user, studentProfile };
	}

	static async updateProfile(userId: string, role: string, input: UpdateProfileInput) {
		const updateData: { nama: string; passwordHash?: string; updatedAt: Date } = {
			nama: input.nama.trim(),
			updatedAt: new Date()
		};

		if (input.newPassword && input.newPassword.trim().length > 0) {
			updateData.passwordHash = await bcrypt.hash(input.newPassword.trim(), 10);
		}

		await db.update(users).set(updateData).where(eq(users.id, userId));
	}
}
