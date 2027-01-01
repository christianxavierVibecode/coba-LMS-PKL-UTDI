<script lang="ts">
	import CodeBlock from '$lib/components/ui/CodeBlock.svelte';

	const curlLogin = [
		'curl -X POST "http://localhost:5173/api/v1/auth/login" \\',
		'  -H "Content-Type: application/json" \\',
		'  -d \'{"email":"mentor@nesaga.sch.id","password":"<password>"}\''
	].join('\n');

	const curlTracks = [
		'curl "http://localhost:5173/api/v1/tracks?page=1&pageSize=20" \\',
		'  -H "Authorization: Bearer <accessToken>"'
	].join('\n');

	const curlMaterial = [
		'curl "http://localhost:5173/api/v1/materials/<materialId>" \\',
		'  -H "Authorization: Bearer <accessToken>"'
	].join('\n');

	const loginResponse = {
		accessToken: '<jwt>',
		tokenType: 'Bearer',
		expiresIn: 3600,
		user: {
			id: '<user-id>',
			nama: 'Mentor TKJ',
			email: 'mentor@nesaga.sch.id',
			role: 'MENTOR'
		}
	};

	const tracksResponse = {
		data: [
			{
				id: '<track-id>',
				title: 'Dasar Jaringan',
				description: 'Pengantar konsep jaringan komputer.',
				isPublished: true,
				createdAt: '2027-01-01T00:00:00.000Z',
				updatedAt: '2027-01-01T00:00:00.000Z',
				createdBy: { id: '<user-id>', nama: 'Mentor TKJ' }
			}
		],
		meta: { page: 1, pageSize: 20, total: 1, totalPages: 1 }
	};

	const trackDetailSample = {
		id: '<track-id>',
		title: 'Dasar Jaringan',
		description: 'Pengantar konsep jaringan komputer.',
		isPublished: true,
		createdAt: '2027-01-01T00:00:00.000Z',
		updatedAt: '2027-01-01T00:00:00.000Z',
		createdBy: { id: '<user-id>', nama: 'Mentor TKJ' },
		phases: [
			{
				id: '<phase-id>',
				title: 'Fase 1',
				description: 'Konsep dasar',
				sortOrder: 1,
				subPhases: [
					{
						id: '<sub-phase-id>',
						title: '1.1 Konsep Jaringan',
						description: 'Pengantar',
						sortOrder: 1,
						materials: [
							{
								id: '<material-id>',
								title: 'Pengantar Jaringan',
								content: '<p>Konten materi</p>',
								attachments: [],
								videoRecommendations: [],
								sortOrder: 1,
								createdAt: '2027-01-01T00:00:00.000Z',
								updatedAt: '2027-01-01T00:00:00.000Z'
							}
						]
					}
				]
			}
		]
	};

	const errorExample = {
		error: {
			code: 'TOKEN_EXPIRED',
			message: 'Sesi token telah berakhir.'
		}
	};
</script>

<svelte:head>
	<title>Dokumentasi API - Nesaga Learning</title>
</svelte:head>

<div class="docs-page">
	<header class="docs-hero">
		<span class="docs-kicker">API Reference · v1</span>
		<h1>Dokumentasi API Track</h1>
		<p>
			Endpoint baca untuk track, fase, sub-fase, dan materi. API ini dirancang untuk aplikasi lain
			yang perlu mengonsumsi kurikulum PKL secara terstruktur.
		</p>
		<div class="docs-meta">
			<span>Read-only</span>
			<span>Bearer JWT</span>
			<span>ADMIN / MENTOR</span>
			<span>Diperbarui 1 Januari 2027</span>
		</div>
	</header>

	<div class="docs-layout">
		<aside class="docs-toc" aria-label="Daftar isi">
			<p class="toc-label">Daftar isi</p>
			<nav>
				<a href="#ringkas">Ringkasan</a>
				<a href="#autentikasi">Autentikasi</a>
				<a href="#endpoints">Endpoint</a>
				<a href="#tracks">GET /tracks</a>
				<a href="#track-detail">Detail track</a>
				<a href="#anak">Fase, sub-fase, materi</a>
				<a href="#visibilitas">Visibilitas</a>
				<a href="#errors">Error</a>
				<a href="#contoh">Contoh</a>
				<a href="#catatan">Catatan</a>
			</nav>
			<div class="toc-note">
				<strong>Base URL</strong>
				<code>http://localhost:5173/api/v1</code>
				<span>Production: domain aplikasi + /api/v1</span>
			</div>
		</aside>

		<main class="docs-content">
			<section id="ringkas">
				<h2>Ringkasan</h2>
				<p class="lead">
					API track ini bersifat read-only. Pengelolaan track, fase, sub-fase, dan materi tetap
					berjalan melalui aplikasi web. API hanya menyediakan pembacaan data untuk konsumen
					eksternal.
				</p>

				<div class="info-grid">
					<div class="info-card">
						<h3>Autentikasi</h3>
						<p>
							Login menghasilkan access token JWT. Kirim token di header
							<code>Authorization: Bearer &lt;token&gt;</code>.
						</p>
					</div>
					<div class="info-card">
						<h3>Peran</h3>
						<p>Endpoint API hanya menerima <code>ADMIN</code> dan <code>MENTOR</code>.</p>
					</div>
					<div class="info-card">
						<h3>Format</h3>
						<p>
							<code>application/json</code>, timestamp ISO 8601 UTC, dan paginasi
							<code>page</code> / <code>pageSize</code>.
						</p>
					</div>
					<div class="info-card">
						<h3>Batas</h3>
						<p>
							Login dibatasi 10 percobaan per IP per 60 detik. Maksimal
							<code>pageSize</code> 100.
						</p>
					</div>
				</div>

				<div class="callout">
					<strong>Catatan scope</strong>
					<span
						>Tidak ada endpoint write, refresh token, SSO, atau fitur sekolah/jurusan di API ini.</span
					>
				</div>
			</section>

			<section id="autentikasi">
				<h2>Autentikasi</h2>
				<p>
					Panggil <code>POST /auth/login</code> dengan email dan password. Respons berisi access token,
					jenis token, masa berlaku, dan data ringkas pengguna.
				</p>

				<CodeBlock title="Login" code={curlLogin} />

				<h3>Respons login</h3>
				<CodeBlock code={JSON.stringify(loginResponse, null, 2)} />

				<h3>Mendapatkan data pengguna</h3>
				<p>
					Panggil <code>GET /auth/me</code> dengan token yang sama untuk memastikan token masih valid
					dan mendapatkan data pengguna berdasarkan baris database terkini.
				</p>
				<CodeBlock
					title="GET /auth/me"
					code={[
						'curl "http://localhost:5173/api/v1/auth/me" \\',
						'  -H "Authorization: Bearer <accessToken>"'
					].join('\n')}
				/>

				<div class="callout callout-warning">
					<strong>Token habis</strong>
					<span
						>Token berlaku sekitar 1 jam. Jika menerima
						<code>401 TOKEN_EXPIRED</code>, lakukan login ulang dan ambil token baru. API ini tidak
						menyediakan refresh token.</span
					>
				</div>
			</section>

			<section id="endpoints">
				<h2>Endpoint</h2>
				<p>Semua endpoint di bawah memerlukan token kecuali <code>/auth/login</code>.</p>

				<div class="table-wrap">
					<table class="docs-table">
						<thead>
							<tr>
								<th>Method</th>
								<th>Path</th>
								<th>Auth</th>
								<th>Deskripsi</th>
							</tr>
						</thead>
						<tbody>
							<tr>
								<td><span class="method">POST</span></td>
								<td><code>/auth/login</code></td>
								<td>—</td>
								<td>Login dan menerima access token</td>
							</tr>
							<tr>
								<td><span class="method">GET</span></td>
								<td><code>/auth/me</code></td>
								<td>Bearer</td>
								<td>Data pengguna berdasarkan token</td>
							</tr>
							<tr>
								<td><span class="method">GET</span></td>
								<td><code>/tracks</code></td>
								<td>Bearer</td>
								<td>Daftar track terbitan dengan paginasi</td>
							</tr>
							<tr>
								<td><span class="method">GET</span></td>
								<td><code>/tracks/:trackId</code></td>
								<td>Bearer</td>
								<td>Detail track lengkap beserta hierarki</td>
							</tr>
							<tr>
								<td><span class="method">GET</span></td>
								<td><code>/phases/:phaseId</code></td>
								<td>Bearer</td>
								<td>Fase beserta sub-fase dan materi</td>
							</tr>
							<tr>
								<td><span class="method">GET</span></td>
								<td><code>/sub-phases/:subPhaseId</code></td>
								<td>Bearer</td>
								<td>Sub-fase beserta materi dan rantai induk</td>
							</tr>
							<tr>
								<td><span class="method">GET</span></td>
								<td><code>/materials/:materialId</code></td>
								<td>Bearer</td>
								<td>Materi beserta rantai induk</td>
							</tr>
						</tbody>
					</table>
				</div>

				<h3 id="tracks">GET /tracks</h3>
				<p>
					Mengambil daftar track terbitan. Secara default hanya track terbitan yang ditampilkan;
					<code>includeDrafts=true</code> menambahkan draft milik pengguna atau seluruh draft untuk ADMIN.
				</p>

				<div class="table-wrap">
					<table class="docs-table">
						<thead>
							<tr>
								<th>Query</th>
								<th>Default</th>
								<th>Keterangan</th>
							</tr>
						</thead>
						<tbody>
							<tr>
								<td><code>page</code></td>
								<td>1</td>
								<td>Nomor halaman, minimal 1.</td>
							</tr>
							<tr>
								<td><code>pageSize</code></td>
								<td>20</td>
								<td>Jumlah per halaman, maksimal 100.</td>
							</tr>
							<tr>
								<td><code>q</code></td>
								<td>—</td>
								<td>Pencarian judul, maksimal 100 karakter.</td>
							</tr>
							<tr>
								<td><code>includeDrafts</code></td>
								<td>false</td>
								<td>Pakai <code>true</code> untuk menyertakan draft yang boleh.</td>
							</tr>
						</tbody>
					</table>
				</div>

				<CodeBlock title="Respons daftar track" code={JSON.stringify(tracksResponse, null, 2)} />

				<h3 id="track-detail">GET /tracks/:trackId</h3>
				<p>
					Mengembalikan track lengkap dengan fase, sub-fase, dan materi. Urutan mengikuti
					<code>sortOrder</code>, lalu <code>id</code> untuk determinisme.
				</p>
				<CodeBlock
					title="Struktur detail track"
					code={JSON.stringify(trackDetailSample, null, 2)}
				/>

				<h3 id="anak">Fase, sub-fase, dan materi</h3>
				<p>
					Endpoint anak mengembalikan data resource plus rantai induk ringkas agar klien dapat
					berpindah konteks:
				</p>
				<ul class="plain-list">
					<li><code>GET /phases/:phaseId</code>: track, fase, sub-fase, dan materi.</li>
					<li><code>GET /sub-phases/:subPhaseId</code>: track, fase, sub-fase, dan materi.</li>
					<li><code>GET /materials/:materialId</code>: track, fase, sub-fase, dan materi.</li>
				</ul>
				<p>
					Field <code>attachments</code> dan <code>videoRecommendations</code> dikembalikan seperti
					tersimpan. Konten <code>content</code> adalah HTML; klien yang merender harus menerapkan sanitasi/CSP
					yang sesuai.
				</p>
			</section>

			<section id="visibilitas">
				<h2>Visibilitas dan peran</h2>
				<ul class="plain-list">
					<li>Track terbitan dapat dibaca ADMIN dan MENTOR.</li>
					<li>Draft hanya dapat dibaca pemilik atau ADMIN.</li>
					<li>
						Draft yang tidak boleh diakses menghasilkan 404, bukan 403, agar keberadaan data tidak
						bocor.
					</li>
					<li>
						<code>includeDrafts=true</code> untuk MENTOR hanya menyertakan draft miliknya; ADMIN dapat
						menyertakan semua draft.
					</li>
					<li>Peran dan status aktif diambil dari database, bukan hanya dari claim token.</li>
				</ul>
			</section>

			<section id="errors">
				<h2>Kesalahan</h2>
				<p>Semua respons error memakai bentuk seragam:</p>
				<CodeBlock code={JSON.stringify(errorExample, null, 2)} />

				<div class="table-wrap">
					<table class="docs-table">
						<thead>
							<tr>
								<th>Status</th>
								<th>Code</th>
								<th>Keterangan</th>
							</tr>
						</thead>
						<tbody>
							<tr>
								<td>400</td>
								<td><code>VALIDATION_ERROR</code></td>
								<td>Input/query tidak valid.</td>
							</tr>
							<tr>
								<td>401</td>
								<td><code>MISSING_TOKEN</code></td>
								<td>Token tidak ada.</td>
							</tr>
							<tr>
								<td>401</td>
								<td><code>INVALID_TOKEN</code></td>
								<td>Signature/claim tidak valid atau audience salah.</td>
							</tr>
							<tr>
								<td>401</td>
								<td><code>TOKEN_EXPIRED</code></td>
								<td>Token sudah habis masa berlaku.</td>
							</tr>
							<tr>
								<td>401</td>
								<td><code>USER_UNAVAILABLE</code></td>
								<td>User tidak ditemukan atau nonaktif.</td>
							</tr>
							<tr>
								<td>403</td>
								<td><code>FORBIDDEN_ROLE</code></td>
								<td>Peran tidak diizinkan untuk endpoint.</td>
							</tr>
							<tr>
								<td>404</td>
								<td><code>NOT_FOUND</code></td>
								<td>Resource tidak ada atau tidak berhak diakses.</td>
							</tr>
							<tr>
								<td>429</td>
								<td><code>TOO_MANY_REQUESTS</code></td>
								<td>Terlalu banyak percobaan login.</td>
							</tr>
						</tbody>
					</table>
				</div>
			</section>

			<section id="contoh">
				<h2>Contoh pemakaian</h2>
				<CodeBlock title="Login" code={curlLogin} />
				<CodeBlock title="Daftar track" code={curlTracks} />
				<CodeBlock title="Detail materi" code={curlMaterial} />

				<div class="callout">
					<strong>Alur sederhana</strong>
					<ol class="inline-list">
						<li>Login untuk mendapatkan <code>accessToken</code>.</li>
						<li>Simpan token di sisi server/session konsumen.</li>
						<li>Kirim token di header <code>Authorization</code> pada setiap request.</li>
						<li>Tangani 401 dengan login ulang; jangan ulangi request tanpa token.</li>
					</ol>
				</div>
			</section>

			<section id="catatan">
				<h2>Catatan operasional</h2>
				<ul class="plain-list">
					<li>API read-only; tidak ada endpoint create/update/delete.</li>
					<li>Gunakan HTTPS di production. Jangan tempatkan token di URL atau log.</li>
					<li>
						CORS dibatasi berdasarkan <code>API_CORS_ORIGIN</code>; izinkan header
						<code>Authorization</code> dan <code>Content-Type</code>.
					</li>
					<li>Jangan asumsikan konten HTML aman; terapkan sanitasi/CSP di klien.</li>
					<li>API tidak mengembalikan sekolah/jurusan karena track bersifat global.</li>
					<li>
						Untuk kebutuhan verifikasi token oleh banyak pihak eksternal, pertimbangkan RS256/JWKS
						di masa depan.
					</li>
				</ul>
			</section>
		</main>
	</div>
</div>

<style>
	.docs-page {
		display: flex;
		flex-direction: column;
		gap: 24px;
	}

	.docs-hero {
		background: #fafafa;
		border: 1px solid #e4e4e7;
		border-radius: 8px;
		padding: 28px;
		display: flex;
		flex-direction: column;
		gap: 12px;
	}

	.docs-kicker {
		font-family: 'JetBrains Mono', monospace;
		font-size: 11px;
		font-weight: 500;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: #71717a;
	}

	.docs-hero h1 {
		margin: 0;
		font-size: clamp(24px, 3.4vw, 32px);
		line-height: 1.15;
		letter-spacing: -0.025em;
		color: #18181b;
	}

	.docs-hero p {
		margin: 0;
		max-width: 760px;
		font-size: 14px;
		line-height: 1.6;
		color: #52525b;
	}

	.docs-meta {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}

	.docs-meta span {
		border: 1px solid #e4e4e7;
		border-radius: 9999px;
		background: #ffffff;
		padding: 3px 9px;
		font-size: 11.5px;
		font-weight: 500;
		color: #52525b;
	}

	.docs-layout {
		display: grid;
		grid-template-columns: 220px minmax(0, 1fr);
		gap: 32px;
		align-items: start;
		min-width: 0;
	}

	.docs-toc {
		position: sticky;
		top: 20px;
		display: flex;
		flex-direction: column;
		gap: 12px;
		min-width: 0;
	}

	.toc-label {
		margin: 0;
		font-size: 11px;
		font-weight: 600;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: #71717a;
	}

	.docs-toc nav {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
		border-top: 1px solid #e4e4e7;
	}

	.docs-toc a {
		padding: 7px 0;
		border-bottom: 1px solid #e4e4e7;
		font-size: 12.5px;
		font-weight: 500;
		color: #52525b;
		text-decoration: none;
	}

	.docs-toc a:hover {
		color: #18181b;
	}

	.toc-note {
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding-top: 10px;
		border-top: 1px solid #e4e4e7;
		font-size: 11.5px;
		color: #71717a;
	}

	.toc-note strong {
		color: #18181b;
	}

	.toc-note code {
		font-size: 11px;
	}

	.docs-content {
		display: flex;
		flex-direction: column;
		gap: 32px;
		min-width: 0;
	}

	.docs-content section {
		display: flex;
		flex-direction: column;
		gap: 10px;
		scroll-margin-top: 20px;
	}

	.docs-content h2 {
		margin: 0;
		font-size: 20px;
		line-height: 1.25;
		letter-spacing: -0.02em;
		color: #18181b;
	}

	.docs-content h3 {
		margin: 10px 0 0;
		font-size: 15px;
		font-weight: 600;
		color: #18181b;
	}

	.docs-content p {
		margin: 0;
		font-size: 13.5px;
		line-height: 1.6;
		color: #52525b;
	}

	.docs-content .lead {
		font-size: 14px;
		color: #3f3f46;
	}

	code {
		font-family: 'JetBrains Mono', monospace;
		font-size: 0.9em;
		background: #f4f4f5;
		border: 1px solid #e4e4e7;
		border-radius: 4px;
		padding: 1px 4px;
		color: #18181b;
	}

	.info-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12px;
		margin-top: 4px;
	}

	.info-card {
		border: 1px solid #e4e4e7;
		border-radius: 8px;
		background: #ffffff;
		padding: 16px;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}

	.info-card h3 {
		margin: 0;
		font-size: 13.5px;
		font-weight: 600;
		color: #18181b;
	}

	.info-card p {
		margin: 0;
		font-size: 12.5px;
		line-height: 1.55;
		color: #52525b;
	}

	.callout {
		display: flex;
		flex-direction: column;
		gap: 4px;
		border: 1px solid #e4e4e7;
		border-left: 3px solid #18181b;
		border-radius: 6px;
		background: #fafafa;
		padding: 12px 14px;
		font-size: 12.5px;
		line-height: 1.55;
		color: #52525b;
	}

	.callout strong {
		color: #18181b;
	}

	.callout-warning {
		border-left-color: #b45309;
		background: #fffbeb;
		border-color: #fde68a;
	}

	.plain-list {
		margin: 0;
		padding-left: 18px;
		display: flex;
		flex-direction: column;
		gap: 6px;
		font-size: 13px;
		line-height: 1.55;
		color: #52525b;
	}

	.inline-list {
		margin: 0;
		padding-left: 18px;
		display: flex;
		flex-direction: column;
		gap: 4px;
		font-size: 12.5px;
		color: #52525b;
	}

	.table-wrap {
		width: 100%;
		overflow-x: auto;
		border: 1px solid #e4e4e7;
		border-radius: 8px;
		background: #ffffff;
	}

	.docs-table {
		width: 100%;
		min-width: 520px;
		border-collapse: collapse;
		font-size: 12.5px;
	}

	.docs-table th {
		text-align: left;
		padding: 10px 12px;
		background: #fafafa;
		border-bottom: 1px solid #e4e4e7;
		font-size: 11px;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: #71717a;
		white-space: nowrap;
	}

	.docs-table td {
		padding: 10px 12px;
		border-bottom: 1px solid #e4e4e7;
		color: #52525b;
		vertical-align: top;
	}

	.docs-table tr:last-child td {
		border-bottom: 0;
	}

	.docs-table code {
		font-size: 11.5px;
	}

	.method {
		display: inline-block;
		min-width: 42px;
		border: 1px solid #e4e4e7;
		border-radius: 4px;
		background: #f4f4f5;
		padding: 2px 6px;
		font-family: 'JetBrains Mono', monospace;
		font-size: 10.5px;
		font-weight: 600;
		color: #18181b;
		text-align: center;
	}

	@media (max-width: 860px) {
		.docs-layout {
			grid-template-columns: 1fr;
			gap: 20px;
		}

		.docs-toc {
			position: static;
		}

		.docs-toc nav {
			flex-direction: row;
			overflow-x: auto;
			border-top: 0;
			border-bottom: 1px solid #e4e4e7;
			padding-bottom: 6px;
		}

		.docs-toc a {
			white-space: nowrap;
			border-bottom: 0;
			border-radius: 9999px;
			border: 1px solid #e4e4e7;
			padding: 5px 10px;
		}

		.toc-note {
			display: none;
		}
	}

	@media (max-width: 560px) {
		.docs-hero {
			padding: 22px 20px;
		}

		.info-grid {
			grid-template-columns: 1fr;
		}

		.docs-content {
			gap: 26px;
		}
	}
</style>
