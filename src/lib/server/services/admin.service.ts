import { db } from '../db';
import { sessions, users } from '../db/schema';
import { and, asc, count, desc, eq, ilike, or } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import { AuditLogService } from './audit-log.service';
import { ServiceError, type Actor } from './track.service';
import type { UserCreateInput, UserUpdateInput } from '$lib/validators';

function assertAdmin(actor: Actor | null | undefined): Actor {
	if (!actor || actor.role !== 'ADMIN') throw new ServiceError('Akses ditolak', 403);
	return actor;
}

export interface UserListFilters {
	role?: 'ADMIN' | 'MENTOR';
	search?: string;
	page?: number;
	pageSize?: number;
}

export const UserAdminService = {
	async list(actor: Actor, filters: UserListFilters = {}) {
		const admin = assertAdmin(actor);
		const page = Math.max(1, filters.page ?? 1);
		const pageSize = Math.min(50, Math.max(1, filters.pageSize ?? 12));
		const conditions: any[] = [];
		if (filters.role) conditions.push(eq(users.role, filters.role));
		if (filters.search) {
			conditions.push(
				or(ilike(users.nama, `%${filters.search}%`), ilike(users.email, `%${filters.search}%`))
			);
		}

		const where = conditions.length ? and(...conditions) : undefined;
		const [rows, [totalRow]] = await Promise.all([
			db
				.select({
					id: users.id,
					email: users.email,
					nama: users.nama,
					role: users.role,
					isActive: users.isActive,
					mustChangePassword: users.mustChangePassword,
					createdAt: users.createdAt
				})
				.from(users)
				.where(where)
				.orderBy(desc(users.createdAt))
				.limit(pageSize)
				.offset((page - 1) * pageSize),
			db.select({ value: count() }).from(users).where(where)
		]);
		const total = Number(totalRow?.value ?? 0);
		return {
			items: rows,
			total,
			page,
			pageSize,
			totalPages: Math.max(1, Math.ceil(total / pageSize))
		};
	},

	async create(actor: Actor, input: UserCreateInput) {
		const admin = assertAdmin(actor);
		const email = input.email.trim().toLowerCase();
		const passwordHash = await bcrypt.hash(input.password, 10);
		try {
			const created = await db
				.insert(users)
				.values({
					email,
					passwordHash,
					nama: input.nama.trim(),
					role: input.role,
					isActive: true
				})
				.returning();
			const createdUser = created[0];
			if (!createdUser) throw new ServiceError('Gagal membuat pengguna');
			await AuditLogService.logAction({
				actorId: admin.id,
				action: 'USER_CREATE',
				targetEntity: 'user',
				targetId: createdUser.id,
				metadata: { email: createdUser.email, role: createdUser.role }
			});
			return createdUser;
		} catch (err: any) {
			if (err?.code === '23505') throw new ServiceError('Email sudah terdaftar');
			throw err;
		}
	},

	async update(actor: Actor, userId: string, input: UserUpdateInput) {
		const admin = assertAdmin(actor);
		const [existing] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
		if (!existing) throw new ServiceError('Pengguna tidak ditemukan', 404);

		const passwordHash = input.password ? await bcrypt.hash(input.password, 10) : undefined;
		try {
			await db
				.update(users)
				.set({
					nama: input.nama.trim(),
					role: input.role,
					isActive: input.isActive ?? existing.isActive,
					...(passwordHash ? { passwordHash } : {})
				})
				.where(eq(users.id, userId));
			await AuditLogService.logAction({
				actorId: admin.id,
				actorName: admin.name ?? null,
				actorEmail: admin.email ?? null,
				action: 'USER_UPDATE',
				targetEntity: 'user',
				targetId: userId,
				metadata: { nama: input.nama, role: input.role }
			});
		} catch (err: any) {
			if (err?.code === '23505') throw new ServiceError('Email sudah terdaftar');
			throw err;
		}
	},

	async deactivate(actor: Actor, userId: string) {
		const admin = assertAdmin(actor);
		if (admin.id === userId) throw new ServiceError('Akun tidak dapat dinonaktifkan sendiri', 400);
		const [existing] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
		if (!existing) throw new ServiceError('Pengguna tidak ditemukan', 404);
		if (existing.role === 'ADMIN') {
			const [{ value }] = await db
				.select({ value: count() })
				.from(users)
				.where(eq(users.role, 'ADMIN'));
			if (Number(value) <= 1) throw new ServiceError('Tidak boleh menonaktifkan admin terakhir');
		}
		await db.transaction(async (tx) => {
			await tx.update(users).set({ isActive: false }).where(eq(users.id, userId));
			await tx.delete(sessions).where(eq(sessions.userId, userId));
		});
		await AuditLogService.logAction({
			actorId: admin.id,
			actorName: admin.name ?? null,
			actorEmail: admin.email ?? null,
			action: 'USER_DEACTIVATE',
			targetEntity: 'user',
			targetId: userId,
			metadata: { role: existing.role }
		});
	},

	async reactivate(actor: Actor, userId: string) {
		const admin = assertAdmin(actor);
		const [existing] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
		if (!existing) throw new ServiceError('Pengguna tidak ditemukan', 404);
		await db.update(users).set({ isActive: true }).where(eq(users.id, userId));
		await AuditLogService.logAction({
			actorId: admin.id,
			actorName: admin.name ?? null,
			actorEmail: admin.email ?? null,
			action: 'USER_REACTIVATE',
			targetEntity: 'user',
			targetId: userId,
			metadata: { role: existing.role }
		});
	}
};
