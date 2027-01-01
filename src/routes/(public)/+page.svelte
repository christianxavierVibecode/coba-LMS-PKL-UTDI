<script lang="ts">
	let features = [
		{
			title: 'Multi-Sekolah & Multi-Jurusan',
			desc: 'Setiap sekolah dan jurusan memiliki ruang track pembelajarannya sendiri.'
		},
		{
			title: 'Track Belajar Terstruktur',
			desc: 'Fase, sub-fase, dan materi tersusun rapi dari dasar hingga mahir.'
		},
		{
			title: 'Akses Sesuai Peran',
			desc: 'Admin dan mentor mengelola konten, siswa membaca track yang dipublikasikan.'
		}
	];
</script>

<svelte:head>
	<title>Nesaga Learning - Platform Track Belajar PKL</title>
</svelte:head>

<section class="hero">
	<span class="hero-chip">Platform Pembelajaran PKL</span>
	<h1>Track Belajar yang rapi untuk setiap sekolah dan jurusan.</h1>
	<p>
		Nesaga Learning membantu sekolah mengelola track pembelajaran praktik kerja lapangan secara
		terstruktur, dari fase dasar sampai materi lanjutan.
	</p>
	<div class="hero-actions">
		<a href="/tracks" class="btn-primary-gradient hero-btn">Jelajahi Track Pembelajaran</a>
		<a href="/login" class="hero-btn secondary">Masuk Portal</a>
	</div>
</section>

<section class="feature-grid">
	{#each features as item}
		<div class="feature-card">
			<h2>{item.title}</h2>
			<p>{item.desc}</p>
		</div>
	{/each}
</section>

<style>
	.hero {
		background: linear-gradient(135deg, #eef2ff 0%, #ecfeff 100%);
		border: 1px solid #e0e7ff;
		border-radius: 18px;
		padding: 34px 26px;
		display: flex;
		flex-direction: column;
		gap: 12px;
		margin-bottom: 20px;
	}

	.hero-chip {
		align-self: flex-start;
		background: #ffffff;
		border: 1px solid #c7d2fe;
		color: #4338ca;
		font-size: 10.5px;
		font-weight: 700;
		padding: 5px 10px;
		border-radius: 999px;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}

	.hero h1 {
		font-family: var(--font-macro, sans-serif);
		font-size: clamp(24px, 4vw, 38px);
		line-height: 1.15;
		letter-spacing: -0.025em;
		color: #0f172a;
		max-width: 720px;
	}

	.hero p {
		font-size: 14px;
		color: #475569;
		max-width: 640px;
		line-height: 1.65;
	}

	.hero-actions {
		display: flex;
		gap: 10px;
		flex-wrap: wrap;
		margin-top: 4px;
	}

	.hero-btn {
		padding: 10px 16px;
		border-radius: 10px;
		font-size: 13px;
		font-weight: 700;
		text-decoration: none;
	}

	.hero-btn.secondary {
		background: #ffffff;
		color: #334155;
		border: 1px solid #cbd5e1;
	}

	.feature-grid {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 14px;
	}

	.feature-card {
		background: #ffffff;
		border: 1px solid #e2e8f0;
		border-radius: 14px;
		padding: 18px;
	}

	.feature-card h2 {
		font-family: var(--font-macro, sans-serif);
		font-size: 14.5px;
		color: #0f172a;
		margin-bottom: 6px;
	}

	.feature-card p {
		font-size: 12.5px;
		color: #64748b;
		line-height: 1.6;
	}

	@media (max-width: 800px) {
		.feature-grid {
			grid-template-columns: 1fr;
		}
		.hero {
			padding: 24px 18px;
		}
	}
</style>
