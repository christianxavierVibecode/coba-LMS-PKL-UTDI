<script lang="ts">
	let features = [
		{
			title: 'Multi-Sekolah & Multi-Jurusan',
			desc: 'Setiap sekolah dan jurusan memiliki ruang track pembelajarannya sendiri dengan isolasi akses yang jelas.'
		},
		{
			title: 'Track Belajar Terstruktur',
			desc: 'Materi disusun berurutan ke dalam Fase, Sub-Fase, dan Materi lengkap dengan lampiran serta rekomendasi video.'
		},
		{
			title: 'Akses Sesuai Peran',
			desc: 'Admin dan mentor mengelola kurikulum serta materi sekolah, sementara siswa fokus mempelajari track yang dipublikasikan.'
		}
	];

	let steps = [
		{
			num: '01',
			title: 'Pilih Track Pembelajaran',
			desc: 'Telusuri track PKL yang dipublikasikan sesuai sekolah dan jurusan Anda.'
		},
		{
			num: '02',
			title: 'Ikuti Fase & Sub-Fase',
			desc: 'Pelajari tahapan kurikulum secara berurutan dari kompetensi dasar hingga lanjutan.'
		},
		{
			num: '03',
			title: 'Pelajari Materi & Lampiran',
			desc: 'Akses panduan bacaan, dokumen pendukung, dan referensi video dalam satu tampilan.'
		}
	];
</script>

<svelte:head>
	<title>Nesaga Learning - Platform Track Belajar PKL</title>
</svelte:head>

<div class="landing-page">
	<section class="hero">
		<span class="hero-pill">
			<span class="pill-dot"></span>
			Platform Track Belajar PKL
		</span>
		<h1>Track Belajar terstruktur untuk setiap sekolah dan jurusan.</h1>
		<p>
			Nesaga Learning Community (NLC) membantu sekolah dan mentor mengelola track pembelajaran
			Praktik Kerja Lapangan (PKL) secara rapi, dari fase dasar hingga materi lanjutan.
		</p>
		<div class="hero-actions">
			<a href="/tracks" class="btn-primary">Jelajahi Track Pembelajaran</a>
			<a href="/login" class="btn-secondary">Masuk Portal</a>
		</div>
	</section>

	<section class="section-block">
		<div class="section-header">
			<h2>Dirancang untuk Kebutuhan PKL</h2>
			<p>Satu ruang kerja terpadu untuk mengelola dan mempelajari kurikulum PKL.</p>
		</div>
		<div class="feature-grid">
			{#each features as item}
				<div class="feature-card">
					<h3>{item.title}</h3>
					<p>{item.desc}</p>
				</div>
			{/each}
		</div>
	</section>

	<section class="section-block">
		<div class="section-header">
			<h2>Alur Pembelajaran</h2>
			<p>Struktur hierarki Fase, Sub-Fase, dan Materi yang mudah diikuti.</p>
		</div>
		<div class="steps-grid">
			{#each steps as step}
				<div class="step-card">
					<span class="step-num">{step.num}</span>
					<h3>{step.title}</h3>
					<p>{step.desc}</p>
				</div>
			{/each}
		</div>
	</section>
</div>

<style>
	.landing-page {
		display: flex;
		flex-direction: column;
		gap: 32px;
	}

	.hero {
		background: #fafafa;
		border: 1px solid #e4e4e7;
		border-radius: 8px;
		padding: 36px 32px;
		display: flex;
		flex-direction: column;
		gap: 14px;
	}

	.hero-pill {
		align-self: flex-start;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		background: #ffffff;
		border: 1px solid #e4e4e7;
		color: #52525b;
		font-size: 12px;
		font-weight: 500;
		padding: 4px 10px;
		border-radius: 9999px;
	}

	.pill-dot {
		width: 6px;
		height: 6px;
		border-radius: 9999px;
		background: #059669;
	}

	.hero h1 {
		font-size: clamp(24px, 3.6vw, 34px);
		font-weight: 600;
		line-height: 1.2;
		letter-spacing: -0.025em;
		color: #18181b;
		max-width: 680px;
		margin: 0;
	}

	.hero p {
		font-size: 14px;
		color: #52525b;
		max-width: 620px;
		line-height: 1.6;
		margin: 0;
	}

	.hero-actions {
		display: flex;
		gap: 10px;
		flex-wrap: wrap;
		margin-top: 6px;
	}

	.btn-primary {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		background: #18181b;
		color: #ffffff;
		padding: 9px 16px;
		border-radius: 6px;
		font-size: 13px;
		font-weight: 500;
		text-decoration: none;
		transition: background-color 100ms ease-out;
	}

	.btn-primary:hover {
		background: #27272a;
	}

	.btn-secondary {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		background: #ffffff;
		color: #18181b;
		border: 1px solid #e4e4e7;
		padding: 9px 16px;
		border-radius: 6px;
		font-size: 13px;
		font-weight: 500;
		text-decoration: none;
		transition:
			border-color 100ms ease-out,
			background-color 100ms ease-out;
	}

	.btn-secondary:hover {
		border-color: #d4d4d8;
		background: #f4f4f5;
	}

	.section-block {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}

	.section-header h2 {
		font-size: 16px;
		font-weight: 600;
		letter-spacing: -0.01em;
		color: #18181b;
		margin: 0 0 4px 0;
	}

	.section-header p {
		font-size: 13px;
		color: #71717a;
		margin: 0;
	}

	.feature-grid,
	.steps-grid {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 16px;
	}

	.feature-card,
	.step-card {
		background: #ffffff;
		border: 1px solid #e4e4e7;
		border-radius: 8px;
		padding: 20px;
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.step-num {
		font-family: 'JetBrains Mono', monospace;
		font-size: 12px;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
		color: #71717a;
	}

	.feature-card h3,
	.step-card h3 {
		font-size: 14px;
		font-weight: 600;
		color: #18181b;
		margin: 0;
	}

	.feature-card p,
	.step-card p {
		font-size: 13px;
		color: #52525b;
		line-height: 1.55;
		margin: 0;
	}

	@media (max-width: 800px) {
		.feature-grid,
		.steps-grid {
			grid-template-columns: 1fr;
		}
		.hero {
			padding: 24px 20px;
		}
	}
</style>
