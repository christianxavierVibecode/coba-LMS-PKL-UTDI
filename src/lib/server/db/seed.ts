import fs from 'fs';
import path from 'path';
import postgres from 'postgres';
import bcrypt from 'bcryptjs';

function readEnvValue(key: string): string | undefined {
	if (process.env[key]) return process.env[key];
	const envPath = path.join(process.cwd(), '.env');
	if (!fs.existsSync(envPath)) return undefined;
	for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
		const trimmed = line.trim();
		if (!trimmed || trimmed.startsWith('#')) continue;
		const idx = trimmed.indexOf('=');
		if (idx === -1) continue;
		const k = trimmed.slice(0, idx).trim();
		if (k !== key) continue;
		return trimmed
			.slice(idx + 1)
			.trim()
			.replace(/^["']|["']$/g, '');
	}
	return undefined;
}

const databaseUrl = readEnvValue('DATABASE_URL');
if (!databaseUrl) throw new Error('DATABASE_URL is not set');

const sql = postgres(databaseUrl, { max: 1, prepare: false });

async function main() {
	console.log('Resetting tables...');
	await sql`
		TRUNCATE TABLE
			student_notes, pkl_placements, school_batches, materials, sub_phases, phases,
			curriculum_tracks, password_reset_otps, oauth_accounts,
			sessions, audit_logs, users
		RESTART IDENTITY CASCADE
	`;

	const passwordHash = await bcrypt.hash('password123', 10);

	const [admin] = await sql`
		INSERT INTO users (email, password_hash, nama, role, is_active)
		VALUES ('admin@nesaga.sch.id', ${passwordHash}, 'Admin Platform', 'ADMIN', true)
		RETURNING id
	`;
	const [mentor] = await sql`
		INSERT INTO users (email, password_hash, nama, role, is_active)
		VALUES ('mentor@nesaga.sch.id', ${passwordHash}, 'Mentor Platform', 'MENTOR', true)
		RETURNING id
	`;

	const seederPath = path.resolve(process.cwd(), '.agents/lms_track_seeders.json');
	const seederData = JSON.parse(fs.readFileSync(seederPath, 'utf-8')) as {
		tracks: Array<{
			title: string;
			description: string | null;
			is_published: boolean;
			phases: Array<{
				title: string;
				description: string | null;
				sort_order: number;
				sub_phases: Array<{
					title: string;
					description: string | null;
					sort_order: number;
					materials: Array<{
						title: string;
						content: string;
						attachments: Array<{ name: string; path: string; mime_type?: string }>;
						video_recommendations: Array<{ title: string; url: string }>;
						sort_order: number;
					}>;
				}>;
			}>;
		}>;
	};

	for (const trackData of seederData.tracks) {
		const [track] = await sql`
			INSERT INTO curriculum_tracks (title, description, is_published, created_by)
			VALUES (
				${trackData.title},
				${trackData.description ?? ''},
				${trackData.is_published ?? true},
				${mentor.id}
			) RETURNING id
		`;

		for (const phaseData of trackData.phases ?? []) {
			const [phase] = await sql`
				INSERT INTO phases (track_id, title, description, sort_order)
				VALUES (${track.id}, ${phaseData.title}, ${phaseData.description ?? ''}, ${phaseData.sort_order})
				RETURNING id
			`;

			for (const subData of phaseData.sub_phases ?? []) {
				const [subPhase] = await sql`
					INSERT INTO sub_phases (phase_id, title, description, sort_order)
					VALUES (${phase.id}, ${subData.title}, ${subData.description ?? ''}, ${subData.sort_order})
					RETURNING id
				`;

				for (const mat of subData.materials ?? []) {
					const normalizedAttachments = (mat.attachments ?? []).map((att) => ({
						name: att.name,
						url: att.path.startsWith('/uploads/materials/')
							? att.path
							: att.path.replace(/^\/uploads\//, '/uploads/materials/'),
						size: 0
					}));

					await sql`
						INSERT INTO materials (sub_phase_id, title, content, attachments, video_recommendations, sort_order)
						VALUES (
							${subPhase.id},
							${mat.title},
							${mat.content},
							${sql.json(normalizedAttachments)},
							${sql.json(mat.video_recommendations ?? [])},
							${mat.sort_order}
						)
					`;
				}
			}
		}
	}

	console.log('Seed selesai.');
	console.log('Login tersedia:');
	console.log('  Admin  : admin@nesaga.sch.id / password123');
	console.log('  Mentor : mentor@nesaga.sch.id / password123');
}

main()
	.catch((err) => {
		console.error(err);
		process.exitCode = 1;
	})
	.finally(async () => {
		await sql.end();
	});
