<script lang="ts">
	import { page } from '$app/stores';

	let timestamp = $state('—');
	let showTechDetails = $state(false);

	$effect(() => {
		timestamp = new Date().toISOString().replace('T', ' ').split('.')[0] + ' UTC';
	});

	let status = $derived($page.status || 500);

	let errorMeta = $derived(() => {
		if (status === 404) {
			return {
				code: '404',
				badge: 'Halaman Tidak Ditemukan',
				pillClass: 'pill-slate',
				title: 'Halaman Tidak Ditemukan',
				sub: 'Halaman yang Anda tuju mungkin telah dipindahkan, dihapus, atau URL yang dimasukkan salah.'
			};
		}
		if (status === 403) {
			return {
				code: '403',
				badge: 'Akses Ditolak',
				pillClass: 'pill-amber',
				title: 'Akses Dibatasi',
				sub: 'Akun Anda tidak memiliki izin untuk mengakses area ini. Pastikan Anda masuk dengan peran yang sesuai.'
			};
		}
		if (status === 401) {
			return {
				code: '401',
				badge: 'Autentikasi Diperlukan',
				pillClass: 'pill-amber',
				title: 'Sesi Berakhir atau Belum Masuk',
				sub: 'Silakan masuk terlebih dahulu ke akun Anda untuk mengakses halaman ini.'
			};
		}
		return {
			code: String(status),
			badge: 'Kendala Teknis Server',
			pillClass: 'pill-rose',
			title: 'Terjadi Kendala pada Server',
			sub: 'Sistem mengalami kesalahan internal saat memproses permintaan Anda. Silakan coba beberapa saat lagi.'
		};
	});
</script>

<svelte:head>
	<title>Error {status} — Nesaga Learning</title>
</svelte:head>

<div class="error-container">
	<main class="error-card">
		<div class="status-row">
			<span class="status-pill {errorMeta().pillClass}">
				<span class="status-dot"></span>
				{errorMeta().badge}
			</span>
			<span class="status-code">HTTP {errorMeta().code}</span>
		</div>

		<div class="error-heading">
			<h1>{errorMeta().title}</h1>
			<p>{errorMeta().sub}</p>
		</div>

		{#if $page.error?.message}
			<div class="error-details-wrap">
				<button
					type="button"
					onclick={() => (showTechDetails = !showTechDetails)}
					class="details-toggle"
				>
					<span>Pesan Detail Sistem</span>
					<svg
						width="14"
						height="14"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						class="toggle-arrow"
						class:toggle-arrow--open={showTechDetails}
					>
						<polyline points="6 9 12 15 18 9" />
					</svg>
				</button>

				{#if showTechDetails}
					<div class="details-body">
						<code class="details-code">{$page.error.message}</code>
					</div>
				{/if}
			</div>
		{/if}

		<div class="meta-box">
			<div class="meta-row">
				<span class="meta-key">URL Path</span>
				<code class="meta-val">{$page.url.pathname}</code>
			</div>
			<div class="meta-divider"></div>
			<div class="meta-row">
				<span class="meta-key">Timestamp</span>
				<code class="meta-val">{timestamp}</code>
			</div>
		</div>

		<div class="error-actions">
			<a href="/" class="btn-primary">Kembali ke Beranda</a>
			<button type="button" class="btn-secondary" onclick={() => history.back()}>
				Halaman Sebelumnya
			</button>
		</div>
	</main>
</div>

<style>
	.error-container {
		min-height: 100vh;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 24px;
		background: #fafafa;
		color: #18181b;
		font-family:
			'Inter',
			-apple-system,
			BlinkMacSystemFont,
			sans-serif;
		box-sizing: border-box;
	}

	.error-card {
		width: 100%;
		max-width: 480px;
		background: #ffffff;
		border: 1px solid #e4e4e7;
		border-radius: 8px;
		padding: 28px 24px;
		display: flex;
		flex-direction: column;
		gap: 20px;
		box-sizing: border-box;
	}

	.status-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
	}

	.status-pill {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-size: 12px;
		font-weight: 500;
		padding: 3px 10px;
		border-radius: 9999px;
		border: 1px solid transparent;
	}

	.status-dot {
		width: 6px;
		height: 6px;
		border-radius: 9999px;
	}

	.pill-slate {
		background: #f4f4f5;
		color: #52525b;
		border-color: #e4e4e7;
	}
	.pill-slate .status-dot {
		background: #71717a;
	}

	.pill-amber {
		background: #fffbeb;
		color: #b45309;
		border-color: #fde68a;
	}
	.pill-amber .status-dot {
		background: #d97706;
	}

	.pill-rose {
		background: #fff1f2;
		color: #be123c;
		border-color: #fecdd3;
	}
	.pill-rose .status-dot {
		background: #e11d48;
	}

	.status-code {
		font-family: 'JetBrains Mono', monospace;
		font-size: 12px;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
		color: #71717a;
	}

	.error-heading h1 {
		font-size: 20px;
		font-weight: 600;
		letter-spacing: -0.02em;
		color: #18181b;
		margin: 0;
	}

	.error-heading p {
		font-size: 13.5px;
		color: #52525b;
		line-height: 1.55;
		margin: 6px 0 0 0;
	}

	.error-details-wrap {
		border: 1px solid #e4e4e7;
		border-radius: 6px;
		overflow: hidden;
		background: #fafafa;
	}

	.details-toggle {
		width: 100%;
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 9px 12px;
		background: transparent;
		border: none;
		font-size: 12.5px;
		font-weight: 500;
		color: #52525b;
		cursor: pointer;
	}

	.details-toggle:hover {
		color: #18181b;
	}

	.toggle-arrow {
		transition: transform 100ms ease-out;
	}

	.toggle-arrow--open {
		transform: rotate(180deg);
	}

	.details-body {
		padding: 10px 12px;
		border-top: 1px solid #e4e4e7;
		background: #ffffff;
	}

	.details-code {
		font-family: 'JetBrains Mono', monospace;
		font-size: 12px;
		color: #be123c;
		word-break: break-word;
	}

	.meta-box {
		border: 1px solid #e4e4e7;
		border-radius: 6px;
		background: #fafafa;
	}

	.meta-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		padding: 9px 12px;
	}

	.meta-divider {
		height: 1px;
		background: #e4e4e7;
	}

	.meta-key {
		font-size: 12px;
		font-weight: 500;
		color: #71717a;
	}

	.meta-val {
		font-family: 'JetBrains Mono', monospace;
		font-size: 12px;
		font-variant-numeric: tabular-nums;
		color: #18181b;
		word-break: break-all;
		text-align: right;
	}

	.error-actions {
		display: flex;
		gap: 10px;
		flex-wrap: wrap;
	}

	.btn-primary {
		flex: 1;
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
		flex: 1;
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
		cursor: pointer;
		transition:
			border-color 100ms ease-out,
			background-color 100ms ease-out;
	}

	.btn-secondary:hover {
		border-color: #d4d4d8;
		background: #f4f4f5;
	}
</style>
