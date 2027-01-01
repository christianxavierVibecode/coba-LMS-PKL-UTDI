import { relations, sql } from 'drizzle-orm';
import {
	pgTable,
	pgEnum,
	uuid,
	text,
	boolean,
	integer,
	timestamp,
	date,
	jsonb,
	unique,
	index,
	primaryKey
} from 'drizzle-orm/pg-core';

export const userRoleEnum = pgEnum('user_role', ['ADMIN', 'MENTOR', 'SISWA']);
export const jenisKelaminEnum = pgEnum('jenis_kelamin', ['Laki-laki', 'Perempuan']);
export const batchStatusEnum = pgEnum('batch_status', [
	'Terjadwal',
	'Berjalan',
	'Selesai',
	'Batal'
]);
export const placementStatusEnum = pgEnum('placement_status', [
	'Aktif',
	'Selesai',
	'Ditarik',
	'Batal'
]);

export const schools = pgTable('schools', {
	id: uuid('id').primaryKey().defaultRandom(),
	nama: text('nama').notNull(),
	npsn: text('npsn').unique(),
	kota: text('kota'),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

export const majors = pgTable(
	'majors',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		schoolId: uuid('school_id').references(() => schools.id, { onDelete: 'restrict' }),
		kode: text('kode').notNull(),
		nama: text('nama').notNull(),
		isActive: boolean('is_active').notNull().default(true)
	},
	(table) => [
		unique('majors_school_kode_unique').on(table.schoolId, table.kode),
		index('idx_majors_school').on(table.schoolId)
	]
);

export const users = pgTable(
	'users',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		email: text('email').notNull().unique(),
		passwordHash: text('password_hash'),
		nama: text('nama').notNull(),
		role: userRoleEnum('role').notNull(),
		schoolId: uuid('school_id').references(() => schools.id, { onDelete: 'restrict' }),
		nim: text('nim').unique(),
		isActive: boolean('is_active').notNull().default(true),
		mustChangePassword: boolean('must_change_password').notNull().default(false),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [index('idx_users_school').on(table.schoolId), index('idx_users_role').on(table.role)]
);

export const sessions = pgTable(
	'sessions',
	{
		id: text('id').primaryKey(),
		userId: uuid('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		expiresAt: timestamp('expires_at', { withTimezone: true }).notNull()
	},
	(table) => [index('idx_sessions_user').on(table.userId)]
);

export const oauthAccounts = pgTable(
	'oauth_accounts',
	{
		provider: text('provider').notNull(),
		providerUserId: text('provider_user_id').notNull(),
		userId: uuid('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [
		primaryKey({ columns: [table.provider, table.providerUserId] }),
		index('idx_oauth_accounts_user').on(table.userId)
	]
);

export const passwordResetOtps = pgTable(
	'password_reset_otps',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		userId: uuid('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		codeHash: text('code_hash').notNull(),
		attempts: integer('attempts').notNull().default(0),
		expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
		usedAt: timestamp('used_at', { withTimezone: true }),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [
		index('idx_password_reset_otps_user').on(table.userId),
		index('idx_password_reset_otps_expires').on(table.expiresAt)
	]
);

export const studentProfiles = pgTable(
	'student_profiles',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		userId: uuid('user_id')
			.notNull()
			.unique()
			.references(() => users.id, { onDelete: 'cascade' }),
		schoolId: uuid('school_id').references(() => schools.id, { onDelete: 'restrict' }),
		majorId: uuid('major_id').references(() => majors.id, { onDelete: 'restrict' }),
		kelas: text('kelas'),
		jenisKelamin: jenisKelaminEnum('jenis_kelamin'),
		nisn: text('nisn').unique()
	},
	(table) => [
		index('idx_student_profiles_school').on(table.schoolId),
		index('idx_student_profiles_major').on(table.majorId)
	]
);

export const curriculumTracks = pgTable(
	'curriculum_tracks',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		schoolId: uuid('school_id').references(() => schools.id, { onDelete: 'restrict' }),
		majorId: uuid('major_id').references(() => majors.id, { onDelete: 'restrict' }),
		title: text('title').notNull(),
		description: text('description'),
		isPublished: boolean('is_published').notNull().default(false),
		createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [
		index('idx_curriculum_tracks_school_major').on(table.schoolId, table.majorId),
		index('idx_curriculum_tracks_published').on(table.isPublished),
		index('idx_curriculum_tracks_creator').on(table.createdBy)
	]
);

export const phases = pgTable(
	'phases',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		trackId: uuid('track_id')
			.notNull()
			.references(() => curriculumTracks.id, { onDelete: 'cascade' }),
		title: text('title').notNull(),
		description: text('description'),
		sortOrder: integer('sort_order').notNull(),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [index('idx_phases_track_sort').on(table.trackId, table.sortOrder)]
);

export const subPhases = pgTable(
	'sub_phases',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		phaseId: uuid('phase_id')
			.notNull()
			.references(() => phases.id, { onDelete: 'cascade' }),
		title: text('title').notNull(),
		description: text('description'),
		sortOrder: integer('sort_order').notNull(),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [index('idx_sub_phases_phase_sort').on(table.phaseId, table.sortOrder)]
);

export const materials = pgTable(
	'materials',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		subPhaseId: uuid('sub_phase_id')
			.notNull()
			.references(() => subPhases.id, { onDelete: 'cascade' }),
		title: text('title').notNull(),
		content: text('content'),
		attachments: jsonb('attachments')
			.$type<Array<{ name: string; url: string; size: number }>>()
			.notNull()
			.default(sql`'[]'::jsonb`),
		videoRecommendations: jsonb('video_recommendations')
			.$type<
				Array<{
					id: string;
					title: string;
					url: string;
					youtubeId: string;
					duration?: string;
					note?: string;
				}>
			>()
			.notNull()
			.default(sql`'[]'::jsonb`),
		sortOrder: integer('sort_order').notNull(),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [index('idx_materials_sub_phase_sort').on(table.subPhaseId, table.sortOrder)]
);

export const auditLogs = pgTable(
	'audit_logs',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		actorId: uuid('actor_id').references(() => users.id, { onDelete: 'set null' }),
		actorNameSnapshot: text('actor_name_snapshot'),
		actorEmailSnapshot: text('actor_email_snapshot'),
		action: text('action').notNull(),
		targetEntity: text('target_entity').notNull(),
		targetId: text('target_id'),
		metadata: jsonb('metadata'),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [
		index('idx_audit_logs_actor').on(table.actorId),
		index('idx_audit_logs_created').on(table.createdAt),
		index('idx_audit_logs_action').on(table.action),
		index('idx_audit_logs_target').on(table.targetEntity, table.targetId)
	]
);

// Modul PKL disiapkan mengikuti schema referensi, belum dipakai UI.
export const schoolBatches = pgTable(
	'school_batches',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		schoolId: uuid('school_id').references(() => schools.id, { onDelete: 'restrict' }),
		tglMulai: date('tgl_mulai').notNull(),
		tglSelesai: date('tgl_selesai').notNull(),
		catatanLabel: text('catatan_label'),
		status: batchStatusEnum('status').notNull().default('Terjadwal'),
		consentVerified: boolean('consent_verified').notNull().default(false),
		consentDate: date('consent_date'),
		catatanEvaluasi: text('catatan_evaluasi'),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [
		index('idx_school_batches_school').on(table.schoolId),
		index('idx_school_batches_dates').on(table.tglMulai, table.tglSelesai)
	]
);

export const pklPlacements = pgTable(
	'pkl_placements',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		studentId: uuid('student_id')
			.notNull()
			.references(() => studentProfiles.id, { onDelete: 'cascade' }),
		batchId: uuid('batch_id')
			.notNull()
			.references(() => schoolBatches.id, { onDelete: 'restrict' }),
		tglMulai: date('tgl_mulai'),
		tglSelesai: date('tgl_selesai'),
		status: placementStatusEnum('status').notNull().default('Aktif'),
		isAnonymized: boolean('is_anonymized').notNull().default(false),
		anonymizedAt: timestamp('anonymized_at', { withTimezone: true })
	},
	(table) => [
		index('idx_pkl_placements_batch').on(table.batchId),
		index('idx_pkl_placements_student').on(table.studentId)
	]
);

export const studentNotes = pgTable(
	'student_notes',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		placementId: uuid('placement_id')
			.notNull()
			.references(() => pklPlacements.id, { onDelete: 'cascade' }),
		authorId: uuid('author_id')
			.notNull()
			.references(() => users.id, { onDelete: 'restrict' }),
		content: text('content').notNull(),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [
		index('idx_student_notes_placement').on(table.placementId),
		index('idx_student_notes_author').on(table.authorId)
	]
);

export const schoolsRelations = relations(schools, ({ many }) => ({
	majors: many(majors),
	users: many(users),
	tracks: many(curriculumTracks)
}));

export const majorsRelations = relations(majors, ({ one, many }) => ({
	school: one(schools, { fields: [majors.schoolId], references: [schools.id] }),
	tracks: many(curriculumTracks),
	students: many(studentProfiles)
}));

export const usersRelations = relations(users, ({ one, many }) => ({
	school: one(schools, { fields: [users.schoolId], references: [schools.id] }),
	profile: one(studentProfiles),
	sessions: many(sessions),
	createdTracks: many(curriculumTracks)
}));

export const curriculumTracksRelations = relations(curriculumTracks, ({ one, many }) => ({
	school: one(schools, { fields: [curriculumTracks.schoolId], references: [schools.id] }),
	major: one(majors, { fields: [curriculumTracks.majorId], references: [majors.id] }),
	phases: many(phases)
}));

export const phasesRelations = relations(phases, ({ one, many }) => ({
	track: one(curriculumTracks, { fields: [phases.trackId], references: [curriculumTracks.id] }),
	subPhases: many(subPhases)
}));

export const subPhasesRelations = relations(subPhases, ({ one, many }) => ({
	phase: one(phases, { fields: [subPhases.phaseId], references: [phases.id] }),
	materials: many(materials)
}));

export const materialsRelations = relations(materials, ({ one }) => ({
	subPhase: one(subPhases, { fields: [materials.subPhaseId], references: [subPhases.id] })
}));
