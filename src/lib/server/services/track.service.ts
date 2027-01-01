import { db } from '../db';
import {
	schools,
	majors,
	studentProfiles,
	curriculumTracks,
	phases,
	subPhases,
	materials
} from '../db/schema';
import { and, asc, count, desc, eq, ilike, inArray, isNull, or, sql } from 'drizzle-orm';
import { AuditLogService } from './audit-log.service';
import type { CreateTrackInput, UpdateTrackInput, MaterialInput } from '$lib/validators';

export type UserRole = 'ADMIN' | 'MENTOR' | 'SISWA';

export interface Actor {
	id: string;
	role: UserRole;
	schoolId: string | null;
}

export class ServiceError extends Error {
	status: number;
	constructor(message: string, status = 400) {
		super(message);
		this.status = status;
	}
}

function assertManager(actor: Actor | null | undefined): Actor {
	if (!actor || (actor.role !== 'ADMIN' && actor.role !== 'MENTOR')) {
		throw new ServiceError('Akses ditolak', 403);
	}
	return actor;
}

function assertAdmin(actor: Actor | null | undefined): Actor {
	if (!actor || actor.role !== 'ADMIN') {
		throw new ServiceError('Akses ditolak', 403);
	}
	return actor;
}

async function resolveSchoolId(actor: Actor, inputSchoolId?: string | null): Promise<string | null> {
	if (actor.role === 'MENTOR' || actor.schoolId) {
		if (!actor.schoolId) throw new ServiceError('Akun belum terhubung ke sekolah', 403);
		return actor.schoolId;
	}
	if (!inputSchoolId) return null;
	const [school] = await db.select({ id: schools.id }).from(schools).where(eq(schools.id, inputSchoolId)).limit(1);
	if (!school) throw new ServiceError('Sekolah tidak ditemukan');
	return school.id;
}

async function validateMajorInSchool(majorId: string | null | undefined, schoolId: string | null): Promise<void> {
	if (!majorId) return;
	if (!schoolId) throw new ServiceError('Jurusan hanya dapat dipilih jika sekolah ditentukan');
	const [major] = await db
		.select({ id: majors.id })
		.from(majors)
		.where(and(eq(majors.id, majorId), eq(majors.schoolId, schoolId)))
		.limit(1);
	if (!major) throw new ServiceError('Jurusan tidak valid untuk sekolah ini');
}

function canManageTrack(actor: Actor, track: { schoolId: string | null }): boolean {
	if (actor.role !== 'ADMIN' && actor.role !== 'MENTOR') return false;
	if (actor.role === 'ADMIN' && !actor.schoolId) return true;
	return actor.schoolId !== null && actor.schoolId === track.schoolId;
}

async function getManageableTrack(actor: Actor, trackId: string) {
	const manager = assertManager(actor);
	const [track] = await db.select().from(curriculumTracks).where(eq(curriculumTracks.id, trackId)).limit(1);
	if (!track) throw new ServiceError('Track tidak ditemukan', 404);
	if (!canManageTrack(manager, track)) throw new ServiceError('Akses ditolak', 403);
	return track;
}

async function getManageablePhase(actor: Actor, phaseId: string) {
	const [phase] = await db.select().from(phases).where(eq(phases.id, phaseId)).limit(1);
	if (!phase) throw new ServiceError('Fase tidak ditemukan', 404);
	await getManageableTrack(actor, phase.trackId);
	return phase;
}

async function getManageableSubPhase(actor: Actor, subPhaseId: string) {
	const [subPhase] = await db.select().from(subPhases).where(eq(subPhases.id, subPhaseId)).limit(1);
	if (!subPhase) throw new ServiceError('Sub-fase tidak ditemukan', 404);
	await getManageablePhase(actor, subPhase.phaseId);
	return subPhase;
}

async function getManageableMaterial(actor: Actor, materialId: string) {
	const [material] = await db.select().from(materials).where(eq(materials.id, materialId)).limit(1);
	if (!material) throw new ServiceError('Materi tidak ditemukan', 404);
	await getManageableSubPhase(actor, material.subPhaseId);
	return material;
}

async function nextOrder(
	kind: 'phase' | 'subPhase' | 'material',
	parentId: string
): Promise<number> {
	if (kind === 'phase') {
		const [row] = await db
			.select({ value: sql<number>`coalesce(max(${phases.sortOrder}), 0)` })
			.from(phases)
			.where(eq(phases.trackId, parentId));
		return Number(row?.value ?? 0) + 1;
	}
	if (kind === 'subPhase') {
		const [row] = await db
			.select({ value: sql<number>`coalesce(max(${subPhases.sortOrder}), 0)` })
			.from(subPhases)
			.where(eq(subPhases.phaseId, parentId));
		return Number(row?.value ?? 0) + 1;
	}
	const [row] = await db
		.select({ value: sql<number>`coalesce(max(${materials.sortOrder}), 0)` })
		.from(materials)
		.where(eq(materials.subPhaseId, parentId));
	return Number(row?.value ?? 0) + 1;
}

function buildTree(
	track: typeof curriculumTracks.$inferSelect,
	phaseRows: Array<typeof phases.$inferSelect>,
	subPhaseRows: Array<typeof subPhases.$inferSelect>,
	materialRows: Array<typeof materials.$inferSelect>
) {
	const materialsBySub = new Map<string, Array<typeof materials.$inferSelect>>();
	for (const m of materialRows) {
		const list = materialsBySub.get(m.subPhaseId) ?? [];
		list.push(m);
		materialsBySub.set(m.subPhaseId, list);
	}
	const subsByPhase = new Map<string, Array<typeof subPhases.$inferSelect>>();
	for (const s of subPhaseRows) {
		const list = subsByPhase.get(s.phaseId) ?? [];
		list.push(s);
		subsByPhase.set(s.phaseId, list);
	}
	return {
		track,
		phases: phaseRows.map((p) => ({
			...p,
			subPhases: (subsByPhase.get(p.id) ?? []).map((s) => ({
				...s,
				materials: materialsBySub.get(s.id) ?? []
			}))
		}))
	};
}

export interface ManagementTrackFilters {
	schoolId?: string;
	majorId?: string;
	search?: string;
	published?: 'all' | 'published' | 'draft';
	page?: number;
	pageSize?: number;
}

export const TrackService = {
	async listTracksForManagement(actor: Actor, filters: ManagementTrackFilters = {}) {
		const manager = assertManager(actor);
		const page = Math.max(1, filters.page ?? 1);
		const pageSize = Math.min(50, Math.max(1, filters.pageSize ?? 12));

		const conditions: any[] = [];
		if (manager.schoolId) {
			conditions.push(eq(curriculumTracks.schoolId, manager.schoolId));
		} else if (filters.schoolId) {
			conditions.push(eq(curriculumTracks.schoolId, filters.schoolId));
		}
		if (filters.majorId) conditions.push(eq(curriculumTracks.majorId, filters.majorId));
		if (filters.search) conditions.push(ilike(curriculumTracks.title, `%${filters.search}%`));
		if (filters.published === 'published') conditions.push(eq(curriculumTracks.isPublished, true));
		if (filters.published === 'draft') conditions.push(eq(curriculumTracks.isPublished, false));

		const where = conditions.length ? and(...conditions) : undefined;
		const [rows, [totalRow]] = await Promise.all([
			db
				.select({
					id: curriculumTracks.id,
					schoolId: curriculumTracks.schoolId,
					majorId: curriculumTracks.majorId,
					title: curriculumTracks.title,
					description: curriculumTracks.description,
					isPublished: curriculumTracks.isPublished,
					createdAt: curriculumTracks.createdAt,
					updatedAt: curriculumTracks.updatedAt,
					schoolName: schools.nama,
					majorName: majors.nama
				})
				.from(curriculumTracks)
				.leftJoin(schools, eq(curriculumTracks.schoolId, schools.id))
				.leftJoin(majors, eq(curriculumTracks.majorId, majors.id))
				.where(where)
				.orderBy(desc(curriculumTracks.updatedAt))
				.limit(pageSize)
				.offset((page - 1) * pageSize),
			db.select({ value: count() }).from(curriculumTracks).where(where)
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

	async listPublishedTracks(filters: {
		schoolId?: string;
		majorScope?: { majorId: string | null } | null;
		majorId?: string;
		search?: string;
		page?: number;
		pageSize?: number;
	}) {
		const page = Math.max(1, filters.page ?? 1);
		const pageSize = Math.min(50, Math.max(1, filters.pageSize ?? 12));
		const conditions: any[] = [eq(curriculumTracks.isPublished, true)];
		if (filters.schoolId) {
			conditions.push(or(eq(curriculumTracks.schoolId, filters.schoolId), isNull(curriculumTracks.schoolId))!);
		}
		if (filters.majorScope) {
			if (filters.majorScope.majorId) {
				conditions.push(
					or(eq(curriculumTracks.majorId, filters.majorScope.majorId), isNull(curriculumTracks.majorId))
				);
			} else {
				conditions.push(isNull(curriculumTracks.majorId));
			}
		} else if (filters.majorId) {
			conditions.push(eq(curriculumTracks.majorId, filters.majorId));
		}
		if (filters.search) conditions.push(ilike(curriculumTracks.title, `%${filters.search}%`));
		const where = and(...conditions);

		const [rows, [totalRow]] = await Promise.all([
			db
				.select({
					id: curriculumTracks.id,
					schoolId: curriculumTracks.schoolId,
					majorId: curriculumTracks.majorId,
					title: curriculumTracks.title,
					description: curriculumTracks.description,
					updatedAt: curriculumTracks.updatedAt,
					schoolName: schools.nama,
					majorName: majors.nama
				})
				.from(curriculumTracks)
				.leftJoin(schools, eq(curriculumTracks.schoolId, schools.id))
				.leftJoin(majors, eq(curriculumTracks.majorId, majors.id))
				.where(where)
				.orderBy(desc(curriculumTracks.updatedAt))
				.limit(pageSize)
				.offset((page - 1) * pageSize),
			db.select({ value: count() }).from(curriculumTracks).where(where)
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

	async getStudentScope(userId: string) {
		const [profile] = await db
			.select({
				schoolId: studentProfiles.schoolId,
				majorId: studentProfiles.majorId,
				schoolName: schools.nama,
				majorName: majors.nama
			})
			.from(studentProfiles)
			.leftJoin(schools, eq(studentProfiles.schoolId, schools.id))
			.leftJoin(majors, eq(studentProfiles.majorId, majors.id))
			.where(eq(studentProfiles.userId, userId))
			.limit(1);
		return profile ?? null;
	},

	async getTrackForManagement(actor: Actor, trackId: string) {
		const manager = assertManager(actor);
		const [row] = await db
			.select({
				track: curriculumTracks,
				schoolName: schools.nama,
				majorName: majors.nama
			})
			.from(curriculumTracks)
			.leftJoin(schools, eq(curriculumTracks.schoolId, schools.id))
			.leftJoin(majors, eq(curriculumTracks.majorId, majors.id))
			.where(eq(curriculumTracks.id, trackId))
			.limit(1);
		if (!row) throw new ServiceError('Track tidak ditemukan', 404);
		if (!canManageTrack(manager, row.track)) throw new ServiceError('Akses ditolak', 403);

		const phaseRows = await db
			.select()
			.from(phases)
			.where(eq(phases.trackId, trackId))
			.orderBy(asc(phases.sortOrder), asc(phases.createdAt));
		const phaseIds = phaseRows.map((p) => p.id);

		const subPhaseRows = phaseIds.length
			? await db
					.select()
					.from(subPhases)
					.where(inArray(subPhases.phaseId, phaseIds))
					.orderBy(asc(subPhases.sortOrder), asc(subPhases.createdAt))
			: [];
		const subIds = subPhaseRows.map((s) => s.id);
		const materialRows = subIds.length
			? await db
					.select()
					.from(materials)
					.where(inArray(materials.subPhaseId, subIds))
					.orderBy(asc(materials.sortOrder), asc(materials.createdAt))
			: [];

		return {
			...buildTree(row.track, phaseRows, subPhaseRows, materialRows),
			schoolName: row.schoolName,
			majorName: row.majorName
		};
	},

	async getPublishedTrack(trackId: string, viewer?: Actor | null) {
		const [row] = await db
			.select({
				track: curriculumTracks,
				schoolName: schools.nama,
				majorName: majors.nama
			})
			.from(curriculumTracks)
			.leftJoin(schools, eq(curriculumTracks.schoolId, schools.id))
			.leftJoin(majors, eq(curriculumTracks.majorId, majors.id))
			.where(and(eq(curriculumTracks.id, trackId), eq(curriculumTracks.isPublished, true)))
			.limit(1);
		if (!row) return null;

		if (viewer?.role === 'SISWA') {
			const scope = await TrackService.getStudentScope(viewer.id);
			if (row.track.schoolId !== null && (!scope || scope.schoolId !== row.track.schoolId)) return null;
			if (row.track.majorId && row.track.majorId !== scope.majorId) return null;
		}

		const phaseRows = await db
			.select()
			.from(phases)
			.where(eq(phases.trackId, trackId))
			.orderBy(asc(phases.sortOrder), asc(phases.createdAt));
		const phaseIds = phaseRows.map((p) => p.id);
		const subPhaseRows = phaseIds.length
			? await db
					.select()
					.from(subPhases)
					.where(inArray(subPhases.phaseId, phaseIds))
					.orderBy(asc(subPhases.sortOrder), asc(subPhases.createdAt))
			: [];
		const subIds = subPhaseRows.map((s) => s.id);
		const materialRows = subIds.length
			? await db
					.select()
					.from(materials)
					.where(inArray(materials.subPhaseId, subIds))
					.orderBy(asc(materials.sortOrder), asc(materials.createdAt))
			: [];

		return {
			...buildTree(row.track, phaseRows, subPhaseRows, materialRows),
			schoolName: row.schoolName,
			majorName: row.majorName
		};
	},

	async createTrack(actor: Actor, input: CreateTrackInput) {
		const manager = assertManager(actor);
		const schoolId = await resolveSchoolId(manager, input.schoolId);
		await validateMajorInSchool(input.majorId, schoolId);

		const [created] = await db
			.insert(curriculumTracks)
			.values({
				schoolId,
				majorId: input.majorId || null,
				title: input.title,
				description: input.description || null,
				createdBy: manager.id
			})
			.returning();

		await AuditLogService.logAction({
			actorId: manager.id,
			action: 'TRACK_CREATE',
			targetEntity: 'curriculum_track',
			targetId: created.id,
			metadata: { title: created.title }
		});
		return created;
	},

	async updateTrack(actor: Actor, trackId: string, input: UpdateTrackInput) {
		const manager = assertManager(actor);
		const track = await getManageableTrack(manager, trackId);
		await validateMajorInSchool(input.majorId, track.schoolId);

		const [updated] = await db
			.update(curriculumTracks)
			.set({
				title: input.title,
				description: input.description || null,
				majorId: input.majorId || null,
				updatedAt: new Date()
			})
			.where(eq(curriculumTracks.id, trackId))
			.returning();

		await AuditLogService.logAction({
			actorId: manager.id,
			action: 'TRACK_UPDATE',
			targetEntity: 'curriculum_track',
			targetId: trackId,
			metadata: { title: updated.title }
		});
		return updated;
	},

	async setTrackPublished(actor: Actor, trackId: string, isPublished: boolean) {
		const manager = assertManager(actor);
		await getManageableTrack(manager, trackId);
		const [updated] = await db
			.update(curriculumTracks)
			.set({ isPublished, updatedAt: new Date() })
			.where(eq(curriculumTracks.id, trackId))
			.returning();
		await AuditLogService.logAction({
			actorId: manager.id,
			action: isPublished ? 'TRACK_PUBLISH' : 'TRACK_UNPUBLISH',
			targetEntity: 'curriculum_track',
			targetId: trackId
		});
		return updated;
	},

	async deleteTrack(actor: Actor, trackId: string) {
		const manager = assertManager(actor);
		await getManageableTrack(manager, trackId);
		await db.delete(curriculumTracks).where(eq(curriculumTracks.id, trackId));
		await AuditLogService.logAction({
			actorId: manager.id,
			action: 'TRACK_DELETE',
			targetEntity: 'curriculum_track',
			targetId: trackId
		});
	},

	async createPhase(actor: Actor, trackId: string, input: { title: string; description?: string }) {
		const manager = assertManager(actor);
		await getManageableTrack(manager, trackId);
		const sortOrder = await nextOrder('phase', trackId);
		const [created] = await db
			.insert(phases)
			.values({
				trackId,
				title: input.title,
				description: input.description || null,
				sortOrder
			})
			.returning();
		return created;
	},

	async updatePhase(actor: Actor, phaseId: string, input: { title: string; description?: string }) {
		const manager = assertManager(actor);
		await getManageablePhase(manager, phaseId);
		const [updated] = await db
			.update(phases)
			.set({ title: input.title, description: input.description || null, updatedAt: new Date() })
			.where(eq(phases.id, phaseId))
			.returning();
		return updated;
	},

	async deletePhase(actor: Actor, phaseId: string) {
		const manager = assertManager(actor);
		await getManageablePhase(manager, phaseId);
		await db.delete(phases).where(eq(phases.id, phaseId));
	},

	async reorderPhases(actor: Actor, trackId: string, ids: string[]) {
		const manager = assertManager(actor);
		await getManageableTrack(manager, trackId);
		await this.reorderChildren(phases, phases.id, phases.trackId, trackId, phases.sortOrder, ids);
	},

	async createSubPhase(actor: Actor, phaseId: string, input: { title: string; description?: string }) {
		const manager = assertManager(actor);
		await getManageablePhase(manager, phaseId);
		const sortOrder = await nextOrder('subPhase', phaseId);
		const [created] = await db
			.insert(subPhases)
			.values({
				phaseId,
				title: input.title,
				description: input.description || null,
				sortOrder
			})
			.returning();
		return created;
	},

	async updateSubPhase(actor: Actor, subPhaseId: string, input: { title: string; description?: string }) {
		const manager = assertManager(actor);
		await getManageableSubPhase(manager, subPhaseId);
		const [updated] = await db
			.update(subPhases)
			.set({ title: input.title, description: input.description || null, updatedAt: new Date() })
			.where(eq(subPhases.id, subPhaseId))
			.returning();
		return updated;
	},

	async deleteSubPhase(actor: Actor, subPhaseId: string) {
		const manager = assertManager(actor);
		await getManageableSubPhase(manager, subPhaseId);
		await db.delete(subPhases).where(eq(subPhases.id, subPhaseId));
	},

	async reorderSubPhases(actor: Actor, phaseId: string, ids: string[]) {
		const manager = assertManager(actor);
		await getManageablePhase(manager, phaseId);
		await this.reorderChildren(subPhases, subPhases.id, subPhases.phaseId, phaseId, subPhases.sortOrder, ids);
	},

	async createMaterial(actor: Actor, subPhaseId: string, input: MaterialInput) {
		const manager = assertManager(actor);
		await getManageableSubPhase(manager, subPhaseId);
		const sortOrder = await nextOrder('material', subPhaseId);
		const [created] = await db
			.insert(materials)
			.values({
				subPhaseId,
				title: input.title,
				content: input.content || '',
				attachments: input.attachments ?? [],
				videoRecommendations: input.videoRecommendations ?? [],
				sortOrder
			})
			.returning();
		return created;
	},

	async updateMaterial(actor: Actor, materialId: string, input: MaterialInput) {
		const manager = assertManager(actor);
		await getManageableMaterial(manager, materialId);
		const [updated] = await db
			.update(materials)
			.set({
				title: input.title,
				content: input.content || '',
				attachments: input.attachments ?? [],
				videoRecommendations: input.videoRecommendations ?? [],
				updatedAt: new Date()
			})
			.where(eq(materials.id, materialId))
			.returning();
		return updated;
	},

	async deleteMaterial(actor: Actor, materialId: string) {
		const manager = assertManager(actor);
		await getManageableMaterial(manager, materialId);
		await db.delete(materials).where(eq(materials.id, materialId));
	},

	async reorderMaterials(actor: Actor, subPhaseId: string, ids: string[]) {
		const manager = assertManager(actor);
		await getManageableSubPhase(manager, subPhaseId);
		await this.reorderChildren(
			materials,
			materials.id,
			materials.subPhaseId,
			subPhaseId,
			materials.sortOrder,
			ids
		);
	},

	async reorderChildren(
		table: any,
		idCol: any,
		parentCol: any,
		parentId: string,
		sortCol: any,
		ids: string[]
	) {
		const rows = await db.select({ id: idCol }).from(table).where(eq(parentCol, parentId));
		const validIds = new Set(rows.map((r: any) => r.id));
		const filtered = ids.filter((id) => validIds.has(id));
		if (!filtered.length) throw new ServiceError('Data urutan tidak valid');

		await db.transaction(async (tx) => {
			for (let i = 0; i < filtered.length; i++) {
				await tx.update(table).set({ sortOrder: i + 1 }).where(eq(idCol, filtered[i]));
			}
		});
	}
};

export const getManagementActor = assertManager;
export const getAdminActor = assertAdmin;
export const resolveScopedSchoolId = resolveSchoolId;
