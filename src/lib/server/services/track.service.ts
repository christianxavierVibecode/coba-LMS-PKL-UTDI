import { db } from '../db';
import { curriculumTracks, phases, subPhases, materials, users } from '../db/schema';
import { and, asc, count, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import { AuditLogService } from './audit-log.service';
import type { CreateTrackInput, UpdateTrackInput, MaterialInput } from '$lib/validators';

export type UserRole = 'ADMIN' | 'MENTOR' | 'SISWA';

export interface Actor {
	id: string;
	role: UserRole;
	name?: string | null;
	email?: string | null;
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

function canManageTrack(actor: Actor, track: { createdBy: string | null }): boolean {
	if (actor.role !== 'MENTOR') return false;
	return track.createdBy === actor.id;
}

async function getManageableTrack(actor: Actor, trackId: string) {
	const manager = assertManager(actor);
	const [track] = await db
		.select()
		.from(curriculumTracks)
		.where(eq(curriculumTracks.id, trackId))
		.limit(1);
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

async function loadTrackWithCreator(trackId: string) {
	const [row] = await db
		.select({ track: curriculumTracks, creatorName: users.nama })
		.from(curriculumTracks)
		.leftJoin(users, eq(curriculumTracks.createdBy, users.id))
		.where(eq(curriculumTracks.id, trackId))
		.limit(1);
	return row ? { track: row.track, creatorName: row.creatorName ?? null } : null;
}

async function loadTrackTree(trackId: string) {
	const phaseRows = await db.select().from(phases).where(eq(phases.trackId, trackId));
	const subPhaseRows = phaseRows.length
		? await db
				.select()
				.from(subPhases)
				.where(
					inArray(
						subPhases.phaseId,
						phaseRows.map((p) => p.id)
					)
				)
		: [];
	const materialRows = subPhaseRows.length
		? await db
				.select()
				.from(materials)
				.where(
					inArray(
						materials.subPhaseId,
						subPhaseRows.map((s) => s.id)
					)
				)
		: [];
	const track = await loadTrackWithCreator(trackId);
	if (!track) return null;
	return buildTree(track.track, phaseRows, subPhaseRows, materialRows);
}

function canAccessApiTrack(actor: Actor, track: typeof curriculumTracks.$inferSelect) {
	return track.isPublished || actor.role === 'ADMIN' || track.createdBy === actor.id;
}

function toTrackSummary(track: typeof curriculumTracks.$inferSelect, creatorName: string | null) {
	return {
		id: track.id,
		title: track.title,
		description: track.description,
		isPublished: track.isPublished,
		createdAt: track.createdAt.toISOString(),
		updatedAt: track.updatedAt.toISOString(),
		createdBy: creatorName ? { id: track.createdBy, nama: creatorName } : null
	};
}

function toMaterial(material: typeof materials.$inferSelect) {
	return {
		id: material.id,
		title: material.title,
		content: material.content,
		attachments: material.attachments,
		videoRecommendations: material.videoRecommendations,
		sortOrder: material.sortOrder,
		createdAt: material.createdAt.toISOString(),
		updatedAt: material.updatedAt.toISOString()
	};
}

function toTreeDetail(tree: ReturnType<typeof buildTree>, creatorName: string | null) {
	return {
		...toTrackSummary(tree.track, creatorName),
		phases: tree.phases.map((phase) => ({
			id: phase.id,
			title: phase.title,
			description: phase.description,
			sortOrder: phase.sortOrder,
			subPhases: phase.subPhases.map((subPhase) => ({
				id: subPhase.id,
				title: subPhase.title,
				description: subPhase.description,
				sortOrder: subPhase.sortOrder,
				materials: subPhase.materials.map(toMaterial)
			}))
		}))
	};
}

function findPhase(tree: ReturnType<typeof buildTree>, phaseId: string) {
	return tree.phases.find((phase) => phase.id === phaseId);
}

function findSubPhase(tree: ReturnType<typeof buildTree>, subPhaseId: string) {
	for (const phase of tree.phases) {
		const subPhase = phase.subPhases.find((item) => item.id === subPhaseId);
		if (subPhase) return { phase, subPhase };
	}
	return null;
}

function findMaterial(tree: ReturnType<typeof buildTree>, materialId: string) {
	for (const phase of tree.phases) {
		for (const subPhase of phase.subPhases) {
			const material = subPhase.materials.find((item) => item.id === materialId);
			if (material) return { phase, subPhase, material };
		}
	}
	return null;
}

export interface ApiTrackFilters {
	q?: string;
	page?: number;
	pageSize?: number;
	includeDrafts?: boolean;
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
		if (manager.role === 'MENTOR') conditions.push(eq(curriculumTracks.createdBy, manager.id));
		if (filters.search) conditions.push(ilike(curriculumTracks.title, `%${filters.search}%`));
		if (filters.published === 'published') conditions.push(eq(curriculumTracks.isPublished, true));
		if (filters.published === 'draft') conditions.push(eq(curriculumTracks.isPublished, false));

		const where = conditions.length ? and(...conditions) : undefined;
		const [rows, [totalRow]] = await Promise.all([
			db
				.select({
					id: curriculumTracks.id,
					title: curriculumTracks.title,
					description: curriculumTracks.description,
					isPublished: curriculumTracks.isPublished,
					createdAt: curriculumTracks.createdAt,
					updatedAt: curriculumTracks.updatedAt
				})
				.from(curriculumTracks)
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
		if (filters.search) conditions.push(ilike(curriculumTracks.title, `%${filters.search}%`));
		const where = and(...conditions);

		const [rows, [totalRow]] = await Promise.all([
			db
				.select({
					id: curriculumTracks.id,
					title: curriculumTracks.title,
					description: curriculumTracks.description,
					updatedAt: curriculumTracks.updatedAt
				})
				.from(curriculumTracks)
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

	async getTrackForManagement(actor: Actor, trackId: string) {
		const manager = assertManager(actor);
		const [row] = await db
			.select()
			.from(curriculumTracks)
			.where(eq(curriculumTracks.id, trackId))
			.limit(1);
		if (!row) throw new ServiceError('Track tidak ditemukan', 404);
		if (!canManageTrack(manager, row)) throw new ServiceError('Akses ditolak', 403);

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

		return buildTree(row, phaseRows, subPhaseRows, materialRows);
	},

	async getPublishedTrack(trackId: string, _viewer?: Actor | null) {
		const [row] = await db
			.select()
			.from(curriculumTracks)
			.where(and(eq(curriculumTracks.id, trackId), eq(curriculumTracks.isPublished, true)))
			.limit(1);
		if (!row) return null;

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

		return buildTree(row, phaseRows, subPhaseRows, materialRows);
	},

	async createTrack(actor: Actor, input: CreateTrackInput) {
		const manager = assertManager(actor);

		const [created] = await db
			.insert(curriculumTracks)
			.values({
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

		const [updated] = await db
			.update(curriculumTracks)
			.set({
				title: input.title,
				description: input.description || null,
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
		await AuditLogService.logAction({
			actorId: manager.id,
			actorName: manager.name ?? null,
			actorEmail: manager.email ?? null,
			action: 'PHASE_CREATE',
			targetEntity: 'phase',
			targetId: created.id,
			metadata: { trackId, title: created.title }
		});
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
		await AuditLogService.logAction({
			actorId: manager.id,
			actorName: manager.name ?? null,
			actorEmail: manager.email ?? null,
			action: 'PHASE_UPDATE',
			targetEntity: 'phase',
			targetId: phaseId,
			metadata: { title: updated?.title }
		});
		return updated;
	},

	async deletePhase(actor: Actor, phaseId: string) {
		const manager = assertManager(actor);
		await getManageablePhase(manager, phaseId);
		const [phase] = await db
			.select({ id: phases.id, title: phases.title })
			.from(phases)
			.where(eq(phases.id, phaseId))
			.limit(1);
		await db.delete(phases).where(eq(phases.id, phaseId));
		await AuditLogService.logAction({
			actorId: manager.id,
			actorName: manager.name ?? null,
			actorEmail: manager.email ?? null,
			action: 'PHASE_DELETE',
			targetEntity: 'phase',
			targetId: phaseId,
			metadata: { title: phase?.title }
		});
	},

	async reorderPhases(actor: Actor, trackId: string, ids: string[]) {
		const manager = assertManager(actor);
		await getManageableTrack(manager, trackId);
		await this.reorderChildren(phases, phases.id, phases.trackId, trackId, phases.sortOrder, ids);
		await AuditLogService.logAction({
			actorId: manager.id,
			actorName: manager.name ?? null,
			actorEmail: manager.email ?? null,
			action: 'PHASE_REORDER',
			targetEntity: 'track',
			targetId: trackId,
			metadata: { ids }
		});
	},

	async createSubPhase(
		actor: Actor,
		phaseId: string,
		input: { title: string; description?: string }
	) {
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
		await AuditLogService.logAction({
			actorId: manager.id,
			actorName: manager.name ?? null,
			actorEmail: manager.email ?? null,
			action: 'SUB_PHASE_CREATE',
			targetEntity: 'sub_phase',
			targetId: created.id,
			metadata: { phaseId, title: created.title }
		});
		return created;
	},

	async updateSubPhase(
		actor: Actor,
		subPhaseId: string,
		input: { title: string; description?: string }
	) {
		const manager = assertManager(actor);
		await getManageableSubPhase(manager, subPhaseId);
		const [updated] = await db
			.update(subPhases)
			.set({ title: input.title, description: input.description || null, updatedAt: new Date() })
			.where(eq(subPhases.id, subPhaseId))
			.returning();
		await AuditLogService.logAction({
			actorId: manager.id,
			actorName: manager.name ?? null,
			actorEmail: manager.email ?? null,
			action: 'SUB_PHASE_UPDATE',
			targetEntity: 'sub_phase',
			targetId: subPhaseId,
			metadata: { title: updated?.title }
		});
		return updated;
	},

	async deleteSubPhase(actor: Actor, subPhaseId: string) {
		const manager = assertManager(actor);
		await getManageableSubPhase(manager, subPhaseId);
		const [subPhase] = await db
			.select({ id: subPhases.id, title: subPhases.title })
			.from(subPhases)
			.where(eq(subPhases.id, subPhaseId))
			.limit(1);
		await db.delete(subPhases).where(eq(subPhases.id, subPhaseId));
		await AuditLogService.logAction({
			actorId: manager.id,
			actorName: manager.name ?? null,
			actorEmail: manager.email ?? null,
			action: 'SUB_PHASE_DELETE',
			targetEntity: 'sub_phase',
			targetId: subPhaseId,
			metadata: { title: subPhase?.title }
		});
	},

	async reorderSubPhases(actor: Actor, phaseId: string, ids: string[]) {
		const manager = assertManager(actor);
		await getManageablePhase(manager, phaseId);
		await this.reorderChildren(
			subPhases,
			subPhases.id,
			subPhases.phaseId,
			phaseId,
			subPhases.sortOrder,
			ids
		);
		await AuditLogService.logAction({
			actorId: manager.id,
			actorName: manager.name ?? null,
			actorEmail: manager.email ?? null,
			action: 'SUB_PHASE_REORDER',
			targetEntity: 'phase',
			targetId: phaseId,
			metadata: { ids }
		});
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
		await AuditLogService.logAction({
			actorId: manager.id,
			actorName: manager.name ?? null,
			actorEmail: manager.email ?? null,
			action: 'MATERIAL_CREATE',
			targetEntity: 'material',
			targetId: created.id,
			metadata: { subPhaseId, title: created.title }
		});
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
		await AuditLogService.logAction({
			actorId: manager.id,
			actorName: manager.name ?? null,
			actorEmail: manager.email ?? null,
			action: 'MATERIAL_UPDATE',
			targetEntity: 'material',
			targetId: materialId,
			metadata: { title: updated?.title }
		});
		return updated;
	},

	async deleteMaterial(actor: Actor, materialId: string) {
		const manager = assertManager(actor);
		await getManageableMaterial(manager, materialId);
		const [material] = await db
			.select({ id: materials.id, title: materials.title })
			.from(materials)
			.where(eq(materials.id, materialId))
			.limit(1);
		await db.delete(materials).where(eq(materials.id, materialId));
		await AuditLogService.logAction({
			actorId: manager.id,
			actorName: manager.name ?? null,
			actorEmail: manager.email ?? null,
			action: 'MATERIAL_DELETE',
			targetEntity: 'material',
			targetId: materialId,
			metadata: { title: material?.title }
		});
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
		await AuditLogService.logAction({
			actorId: manager.id,
			actorName: manager.name ?? null,
			actorEmail: manager.email ?? null,
			action: 'MATERIAL_REORDER',
			targetEntity: 'sub_phase',
			targetId: subPhaseId,
			metadata: { ids }
		});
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
				await tx
					.update(table)
					.set({ sortOrder: i + 1 })
					.where(eq(idCol, filtered[i]));
			}
		});
	},

	async listTracksForApi(actor: Actor, filters: ApiTrackFilters = {}) {
		const page = Math.max(1, filters.page ?? 1);
		const pageSize = Math.min(100, Math.max(1, filters.pageSize ?? 20));
		const conditions: any[] = [];

		if (!filters.includeDrafts) {
			conditions.push(eq(curriculumTracks.isPublished, true));
		} else {
			const ownerCondition =
				actor.role === 'ADMIN' ? sql`true` : eq(curriculumTracks.createdBy, actor.id);

			conditions.push(
				or(
					eq(curriculumTracks.isPublished, true),
					and(eq(curriculumTracks.isPublished, false), ownerCondition)
				)
			);
		}

		if (filters.q) conditions.push(ilike(curriculumTracks.title, `%${filters.q}%`));

		const where = and(...conditions);
		const [rows, [totalRow]] = await Promise.all([
			db
				.select({ track: curriculumTracks, creatorName: users.nama })
				.from(curriculumTracks)
				.leftJoin(users, eq(curriculumTracks.createdBy, users.id))
				.where(where)
				.orderBy(desc(curriculumTracks.updatedAt))
				.limit(pageSize)
				.offset((page - 1) * pageSize),
			db.select({ value: count() }).from(curriculumTracks).where(where)
		]);

		const total = Number(totalRow?.value ?? 0);
		return {
			items: rows.map((row) => toTrackSummary(row.track, row.creatorName ?? null)),
			total,
			page,
			pageSize,
			totalPages: Math.ceil(total / pageSize)
		};
	},

	async getTrackForApi(trackId: string, actor: Actor) {
		const loaded = await loadTrackWithCreator(trackId);
		if (!loaded || !canAccessApiTrack(actor, loaded.track)) return null;

		const tree = await loadTrackTree(trackId);
		if (!tree) return null;
		return toTreeDetail(tree, loaded.creatorName);
	},

	async getPhaseForApi(phaseId: string, actor: Actor) {
		const [phase] = await db.select().from(phases).where(eq(phases.id, phaseId)).limit(1);
		if (!phase) return null;

		const loaded = await loadTrackWithCreator(phase.trackId);
		if (!loaded || !canAccessApiTrack(actor, loaded.track)) return null;

		const tree = await loadTrackTree(phase.trackId);
		const phaseNode = tree ? findPhase(tree, phaseId) : null;
		if (!phaseNode) return null;

		return {
			track: toTrackSummary(loaded.track, loaded.creatorName),
			phase: {
				id: phaseNode.id,
				title: phaseNode.title,
				description: phaseNode.description,
				sortOrder: phaseNode.sortOrder
			},
			subPhases: phaseNode.subPhases.map((subPhase) => ({
				id: subPhase.id,
				title: subPhase.title,
				description: subPhase.description,
				sortOrder: subPhase.sortOrder,
				materials: subPhase.materials.map(toMaterial)
			}))
		};
	},

	async getSubPhaseForApi(subPhaseId: string, actor: Actor) {
		const [subPhase] = await db
			.select()
			.from(subPhases)
			.where(eq(subPhases.id, subPhaseId))
			.limit(1);
		if (!subPhase) return null;

		const [phase] = await db.select().from(phases).where(eq(phases.id, subPhase.phaseId)).limit(1);
		if (!phase) return null;

		const loaded = await loadTrackWithCreator(phase.trackId);
		if (!loaded || !canAccessApiTrack(actor, loaded.track)) return null;

		const tree = await loadTrackTree(phase.trackId);
		const found = tree ? findSubPhase(tree, subPhaseId) : null;
		if (!found) return null;

		return {
			track: toTrackSummary(loaded.track, loaded.creatorName),
			phase: {
				id: phase.id,
				title: phase.title,
				description: phase.description,
				sortOrder: phase.sortOrder
			},
			subPhase: {
				id: found.subPhase.id,
				title: found.subPhase.title,
				description: found.subPhase.description,
				sortOrder: found.subPhase.sortOrder
			},
			materials: found.subPhase.materials.map(toMaterial)
		};
	},

	async getMaterialForApi(materialId: string, actor: Actor) {
		const [material] = await db
			.select()
			.from(materials)
			.where(eq(materials.id, materialId))
			.limit(1);
		if (!material) return null;

		const [subPhase] = await db
			.select()
			.from(subPhases)
			.where(eq(subPhases.id, material.subPhaseId))
			.limit(1);
		if (!subPhase) return null;

		const [phase] = await db.select().from(phases).where(eq(phases.id, subPhase.phaseId)).limit(1);
		if (!phase) return null;

		const loaded = await loadTrackWithCreator(phase.trackId);
		if (!loaded || !canAccessApiTrack(actor, loaded.track)) return null;

		const tree = await loadTrackTree(phase.trackId);
		const found = tree ? findMaterial(tree, materialId) : null;
		if (!found) return null;

		return {
			track: toTrackSummary(loaded.track, loaded.creatorName),
			phase: {
				id: phase.id,
				title: phase.title,
				description: phase.description,
				sortOrder: phase.sortOrder
			},
			subPhase: {
				id: found.subPhase.id,
				title: found.subPhase.title,
				description: found.subPhase.description,
				sortOrder: found.subPhase.sortOrder
			},
			material: toMaterial(found.material)
		};
	}
};

export const getManagementActor = assertManager;
export const getAdminActor = assertAdmin;
