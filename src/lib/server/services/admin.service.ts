import { db } from '../db';
import { schools, majors, users, studentProfiles } from '../db/schema';
import { and, asc, count, desc, eq, ilike, or, sql } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import { AuditLogService } from './audit-log.service';
import { ServiceError, type Actor } from './track.service';
import type { SchoolInput, MajorInput } from '$lib/validators';
import type { UserCreateInput, UserUpdateInput } from '$lib/validators';

function assertAdmin(actor: Actor | null | undefined): Actor {
	if (!actor || actor.role !== 'ADMIN') throw new ServiceError('Akses ditolak', 403);
	return actor;
}

function getScopeSchoolId(actor: Actor): string | null {
	return actor.role === 'ADMIN' ? actor.schoolId : null;
}

export const SchoolService = {
	async listForAdmin(actor: Actor) {
		const admin = assertAdmin(actor);
		if (admin.schoolId) {
			return db.select().from(schools).where(eq(schools.id, admin.schoolId)).orderBy(asc(schools.nama));
		}
		return db.select().from(schools).orderBy(asc(schools.nama));
	},

	async listAll() {
		return db.select().from(schools).orderBy(asc(schools.nama));
	},

	async create(actor: Actor, input: SchoolInput) {
		const admin = assertAdmin(actor);
		if (admin.schoolId) throw new ServiceError('Hanya admin platform yang dapat menambah sekolah', 403);
		const [created] = await db
			.insert(schools)
			.values({
				nama: input.nama,
				npsn: input.npsn?.trim() || null,
				kota: input.kota?.trim() || null
			})
			.returning();
		await AuditLogService.logAction({
			actorId: admin.id,
			action: 'SCHOOL_CREATE',
			targetEntity: 'school',
			targetId: created.id,
			metadata: { nama: created.nama }
		});
		return created;
	},

	async update(actor: Actor, id: string, input: SchoolInput) {
		const admin = assertAdmin(actor);
		if (admin.schoolId && admin.schoolId !== id) throw new ServiceError('Akses ditolak', 403);
		const [updated] = await db
			.update(schools)
			.set({
				nama: input.nama,
				npsn: input.npsn?.trim() || null,
				kota: input.kota?.trim() || null
			})
			.where(eq(schools.id, id))
			.returning();
		if (!updated) throw new ServiceError('Sekolah tidak ditemukan', 404);
		await AuditLogService.logAction({
			actorId: admin.id,
			action: 'SCHOOL_UPDATE',
			targetEntity: 'school',
			targetId: id,
			metadata: { nama: updated.nama }
		});
		return updated;
	}
};

export const MajorService = {
	async listForAdmin(actor: Actor, schoolId?: string) {
		const admin = assertAdmin(actor);
		const conditions: any[] = [];
		if (admin.schoolId) conditions.push(eq(majors.schoolId, admin.schoolId));
		else if (schoolId) conditions.push(eq(majors.schoolId, schoolId));
		const where = conditions.length ? and(...conditions) : undefined;
		return db
			.select({
				id: majors.id,
				schoolId: majors.schoolId,
				kode: majors.kode,
				nama: majors.nama,
				isActive: majors.isActive,
				schoolName: schools.nama
			})
			.from(majors)
			.leftJoin(schools, eq(majors.schoolId, schools.id))
			.where(where)
			.orderBy(asc(schools.nama), asc(majors.nama));
	},

	async listBySchool(schoolId: string, activeOnly = true) {
		const conditions: any[] = [eq(majors.schoolId, schoolId)];
		if (activeOnly) conditions.push(eq(majors.isActive, true));
		return db
			.select({ id: majors.id, kode: majors.kode, nama: majors.nama, isActive: majors.isActive })
			.from(majors)
			.where(and(...conditions))
			.orderBy(asc(majors.nama));
	},

	async create(actor: Actor, input: MajorInput) {
		const admin = assertAdmin(actor);
		const schoolId = admin.schoolId ?? input.schoolId;
		if (admin.schoolId && input.schoolId !== admin.schoolId) throw new ServiceError('Akses ditolak', 403);
		const [school] = await db.select({ id: schools.id }).from(schools).where(eq(schools.id, schoolId)).limit(1);
		if (!school) throw new ServiceError('Sekolah tidak ditemukan', 404);
		try {
			const [created] = await db
				.insert(majors)
				.values({
					schoolId,
					kode: input.kode.trim().toUpperCase(),
					nama: input.nama.trim(),
					isActive: input.isActive ?? true
				})
				.returning();
			await AuditLogService.logAction({
				actorId: admin.id,
				action: 'MAJOR_CREATE',
				targetEntity: 'major',
				targetId: created.id,
				metadata: { kode: created.kode, nama: created.nama }
			});
			return created;
		} catch (err: any) {
			if (err?.code === '23505') throw new ServiceError('Kode jurusan sudah dipakai di sekolah ini');
			throw err;
		}
	},

	async update(actor: Actor, id: string, input: MajorInput) {
		const admin = assertAdmin(actor);
		const [existing] = await db.select().from(majors).where(eq(majors.id, id)).limit(1);
		if (!existing) throw new ServiceError('Jurusan tidak ditemukan', 404);
		if (admin.schoolId && existing.schoolId !== admin.schoolId) throw new ServiceError('Akses ditolak', 403);
		const schoolId = admin.schoolId ?? input.schoolId;
		try {
			const [updated] = await db
				.update(majors)
				.set({
					schoolId,
					kode: input.kode.trim().toUpperCase(),
					nama: input.nama.trim(),
					isActive: input.isActive ?? true
				})
				.where(eq(majors.id, id))
				.returning();
			await AuditLogService.logAction({
				actorId: admin.id,
				action: 'MAJOR_UPDATE',
				targetEntity: 'major',
				targetId: id,
				metadata: { kode: updated.kode, nama: updated.nama }
			});
			return updated;
		} catch (err: any) {
			if (err?.code === '23505') throw new ServiceError('Kode jurusan sudah dipakai di sekolah ini');
			throw err;
		}
	}
};

export interface UserListFilters {
	role?: 'ADMIN' | 'MENTOR' | 'SISWA';
	schoolId?: string;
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
		if (admin.schoolId) {
			conditions.push(
				or(
					eq(users.schoolId, admin.schoolId),
					eq(studentProfiles.schoolId, admin.schoolId)
				)
			);
		} else if (filters.schoolId) {
			conditions.push(
				or(eq(users.schoolId, filters.schoolId), eq(studentProfiles.schoolId, filters.schoolId))
			);
		}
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
					schoolId: users.schoolId,
					nim: users.nim,
					isActive: users.isActive,
					createdAt: users.createdAt,
					profileId: studentProfiles.id,
					profileSchoolId: studentProfiles.schoolId,
					majorId: studentProfiles.majorId,
					kelas: studentProfiles.kelas,
					nisn: studentProfiles.nisn,
					jenisKelamin: studentProfiles.jenisKelamin,
					schoolName: schools.nama,
					majorName: majors.nama
				})
				.from(users)
				.leftJoin(studentProfiles, eq(studentProfiles.userId, users.id))
				.leftJoin(schools, eq(schools.id, sql`coalesce(${users.schoolId}, ${studentProfiles.schoolId})`))
				.leftJoin(majors, eq(majors.id, studentProfiles.majorId))
				.where(where)
				.orderBy(desc(users.createdAt))
				.limit(pageSize)
				.offset((page - 1) * pageSize),
			db
				.select({ value: count() })
				.from(users)
				.leftJoin(studentProfiles, eq(studentProfiles.userId, users.id))
				.where(where)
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
		const schoolId = admin.schoolId ?? input.schoolId ?? null;
		if (!schoolId) throw new ServiceError('Sekolah wajib dipilih untuk pengguna');
		if (input.role === 'SISWA') {
			if (input.majorId) {
				const [major] = await db
					.select({ id: majors.id })
					.from(majors)
					.where(and(eq(majors.id, input.majorId), eq(majors.schoolId, schoolId)))
					.limit(1);
				if (!major) throw new ServiceError('Jurusan tidak valid untuk sekolah ini');
			}
		}
		const passwordHash = await bcrypt.hash(input.password, 10);
		try {
			const created = await db.transaction(async (tx) => {
				const [user] = await tx
					.insert(users)
					.values({
						email,
						passwordHash,
						nama: input.nama.trim(),
						role: input.role,
						schoolId: input.role === 'SISWA' ? null : schoolId,
						nim: input.role === 'SISWA' ? input.nim?.trim() || null : null,
						isActive: true
					})
					.returning();
				if (input.role === 'SISWA') {
					await tx.insert(studentProfiles).values({
						userId: user.id,
						schoolId,
						majorId: input.majorId || null,
						kelas: input.kelas?.trim() || null,
						nisn: input.nisn?.trim() || null,
						jenisKelamin: input.jenisKelamin || null
					});
				}
				return user;
			});
			await AuditLogService.logAction({
				actorId: admin.id,
				action: 'USER_CREATE',
				targetEntity: 'user',
				targetId: created.id,
				metadata: { email: created.email, role: created.role }
			});
			return created;
		} catch (err: any) {
			if (err?.code === '23505') throw new ServiceError('Email, NIM, atau NISN sudah terdaftar');
			throw err;
		}
	},

	async update(actor: Actor, userId: string, input: UserUpdateInput) {
		const admin = assertAdmin(actor);
		const [existing] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
		if (!existing) throw new ServiceError('Pengguna tidak ditemukan', 404);
		if (admin.schoolId) {
			const [profile] = await db
				.select()
				.from(studentProfiles)
				.where(eq(studentProfiles.userId, userId))
				.limit(1);
			const ownerSchool = existing.schoolId ?? profile?.schoolId;
			if (ownerSchool !== admin.schoolId) throw new ServiceError('Akses ditolak', 403);
		}
		const schoolId = admin.schoolId ?? input.schoolId ?? existing.schoolId;
		if (!schoolId) throw new ServiceError('Sekolah wajib dipilih untuk pengguna');
		if (input.role === 'SISWA' && input.majorId) {
			const [major] = await db
				.select({ id: majors.id })
				.from(majors)
				.where(and(eq(majors.id, input.majorId), eq(majors.schoolId, schoolId)))
				.limit(1);
			if (!major) throw new ServiceError('Jurusan tidak valid untuk sekolah ini');
		}

		const passwordHash = input.password ? await bcrypt.hash(input.password, 10) : undefined;
		try {
			await db.transaction(async (tx) => {
				await tx
					.update(users)
					.set({
						nama: input.nama.trim(),
						role: input.role,
						schoolId: input.role === 'SISWA' ? null : schoolId,
						nim: input.role === 'SISWA' ? input.nim?.trim() || null : null,
						isActive: input.isActive ?? existing.isActive,
						...(passwordHash ? { passwordHash } : {})
					})
					.where(eq(users.id, userId));

				const [profile] = await tx
					.select()
					.from(studentProfiles)
					.where(eq(studentProfiles.userId, userId))
					.limit(1);

				if (input.role === 'SISWA') {
					const values = {
						schoolId,
						majorId: input.majorId || null,
						kelas: input.kelas?.trim() || null,
						nisn: input.nisn?.trim() || null,
						jenisKelamin: input.jenisKelamin || null
					};
					if (profile) {
						await tx.update(studentProfiles).set(values).where(eq(studentProfiles.id, profile.id));
					} else {
						await tx.insert(studentProfiles).values({ userId, ...values });
					}
				}
			});
			await AuditLogService.logAction({
				actorId: admin.id,
				action: 'USER_UPDATE',
				targetEntity: 'user',
				targetId: userId,
				metadata: { nama: input.nama, role: input.role }
			});
		} catch (err: any) {
			if (err?.code === '23505') throw new ServiceError('NIM atau NISN sudah terdaftar');
			throw err;
		}
	}
};
