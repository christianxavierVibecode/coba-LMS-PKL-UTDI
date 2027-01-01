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
		return trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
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
			curriculum_tracks, student_profiles, password_reset_otps, oauth_accounts,
			sessions, audit_logs, users, majors, schools
		RESTART IDENTITY CASCADE
	`;

	const passwordHash = await bcrypt.hash('password123', 10);

	const [school1] = await sql`
		INSERT INTO schools (nama, npsn, kota) VALUES ('SMK Nesaga', '20100001', 'Bandung') RETURNING id
	`;
	const [school2] = await sql`
		INSERT INTO schools (nama, npsn, kota) VALUES ('SMK Bina Teknologi', '20100002', 'Cimahi') RETURNING id
	`;

	const [tkj] = await sql`
		INSERT INTO majors (school_id, kode, nama) VALUES (${school1.id}, 'TKJ', 'Teknik Komputer dan Jaringan') RETURNING id
	`;
	const [rpl] = await sql`
		INSERT INTO majors (school_id, kode, nama) VALUES (${school1.id}, 'RPL', 'Rekayasa Perangkat Lunak') RETURNING id
	`;
	await sql`
		INSERT INTO majors (school_id, kode, nama) VALUES (${school2.id}, 'AKL', 'Akuntansi dan Keuangan Lembaga')
	`;

	const [admin] = await sql`
		INSERT INTO users (email, password_hash, nama, role, school_id, is_active)
		VALUES ('admin@nesaga.sch.id', ${passwordHash}, 'Admin Platform', 'ADMIN', NULL, true) RETURNING id
	`;
	const [mentor] = await sql`
		INSERT INTO users (email, password_hash, nama, role, school_id, is_active)
		VALUES ('mentor@nesaga.sch.id', ${passwordHash}, 'Mentor TKJ', 'MENTOR', ${school1.id}, true) RETURNING id
	`;
	const [siswa] = await sql`
		INSERT INTO users (email, password_hash, nama, role, school_id, nim, is_active)
		VALUES ('siswa@nesaga.sch.id', ${passwordHash}, 'Siswa TKJ', 'SISWA', NULL, '2026001', true) RETURNING id
	`;
	await sql`
		INSERT INTO student_profiles (user_id, school_id, major_id, kelas, jenis_kelamin, nisn)
		VALUES (${siswa.id}, ${school1.id}, ${tkj.id}, 'XI TKJ 1', 'Laki-laki', '0091234567')
	`;
	const [siswa2] = await sql`
		INSERT INTO users (email, password_hash, nama, role, school_id, nim, is_active)
		VALUES ('siswa2@nesaga.sch.id', ${passwordHash}, 'Siswa RPL', 'SISWA', NULL, '2026002', true) RETURNING id
	`;
	await sql`
		INSERT INTO student_profiles (user_id, school_id, major_id, kelas, jenis_kelamin, nisn)
		VALUES (${siswa2.id}, ${school1.id}, ${rpl.id}, 'XI RPL 1', 'Perempuan', '0091234568')
	`;

	const [track] = await sql`
		INSERT INTO curriculum_tracks (school_id, major_id, title, description, is_published, created_by)
		VALUES (
			${school1.id}, ${tkj.id},
			'Dasar Jaringan Komputer untuk PKL',
			'Track pembelajaran dasar untuk siswa PKL bidang Teknik Komputer dan Jaringan.',
			true, ${admin.id}
		) RETURNING id
	`;
	const [phase1] = await sql`
		INSERT INTO phases (track_id, title, description, sort_order)
		VALUES (${track.id}, 'Fase 1: Pengenalan Jaringan', 'Konsep dasar jaringan dan perangkatnya.', 1) RETURNING id
	`;
	const [sub1] = await sql`
		INSERT INTO sub_phases (phase_id, title, description, sort_order)
		VALUES (${phase1.id}, '1.1 Topologi dan Perangkat Jaringan', 'Mengenal topologi dan perangkat jaringan dasar.', 1) RETURNING id
	`;
	await sql`
		INSERT INTO materials (sub_phase_id, title, content, sort_order)
		VALUES (
			${sub1.id},
			'Pengenalan Perangkat Jaringan',
			'<h2>Perangkat Jaringan Dasar</h2><p>Router menghubungkan jaringan berbeda, switch menghubungkan perangkat dalam satu jaringan, dan access point menyediakan koneksi nirkabel.</p><ul><li>Router</li><li>Switch</li><li>Access Point</li></ul>',
			1
		)
	`;

	await sql`
		INSERT INTO curriculum_tracks (school_id, major_id, title, description, is_published, created_by)
		VALUES (
			${school1.id}, ${rpl.id},
			'Dasar Pemrograman Web untuk PKL',
			'Track pembelajaran dasar pemrograman web (draft).',
			false, ${admin.id}
		)
	`;

	console.log('Seed selesai.');
	console.log('Login tersedia:');
	console.log('  Admin  : admin@nesaga.sch.id / password123');
	console.log('  Mentor : mentor@nesaga.sch.id / password123');
	console.log('  Siswa  : siswa@nesaga.sch.id / password123');
}

main()
	.catch((err) => {
		console.error(err);
		process.exitCode = 1;
	})
	.finally(async () => {
		await sql.end();
	});
