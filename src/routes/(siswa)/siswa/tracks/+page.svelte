<script lang="ts">
	import { goto } from '$app/navigation';
	import PageHeaderCard from '$lib/components/ui/PageHeaderCard.svelte';
	import EmptyState from '$lib/components/ui/EmptyState.svelte';
	import PaginationFooter from '$lib/components/ui/PaginationFooter.svelte';

	let { data } = $props();
	let search = $state(data.q);

	function goPage(page: number) {
		const params = new URLSearchParams();
		if (search.trim()) params.set('q', search.trim());
		if (page > 1) params.set('page', String(page));
		goto(`/siswa/tracks?${params.toString()}`, { keepFocus: true });
	}
</script>

<svelte:head>
	<title>Track Pembelajaran - Siswa</title>
</svelte:head>

<PageHeaderCard
	title="Track Pembelajaran"
	subtitle={data.profile
		? `Track untuk ${data.profile.schoolName ?? 'sekolah Anda'} — ${data.profile.majorName ?? 'semua jurusan'}.`
		: 'Track pembelajaran yang dipublikasikan untuk Anda.'}
	breadcrumbs={[{ label: 'Siswa', href: '/siswa/tracks' }, { label: 'Track Pembelajaran' }]}
/>

{#if !data.profile}
	<EmptyState
		title="Profil siswa belum lengkap"
		description="Akun Anda belum terhubung ke data sekolah dan jurusan. Hubungi administrator sekolah."
	/>
{:else}
	<form method="GET" class="search-form">
		<input
			type="search"
			name="q"
			bind:value={search}
			placeholder="Cari judul track..."
			class="search-input"
			aria-label="Cari track"
		/>
		<button type="submit" class="btn-primary-gradient search-btn">Cari</button>
	</form>

	{#if data.items.length === 0}
		<EmptyState
			title="Belum ada track tersedia"
			description="Belum ada track pembelajaran yang dipublikasikan untuk sekolah dan jurusan Anda."
		/>
	{:else}
		<div class="track-grid">
			{#each data.items as track (track.id)}
				<a href="/siswa/tracks/{track.id}" class="track-card">
					<div class="card-chips">
						<span class="badge badge-primary">{track.schoolName ?? 'Sekolah'}</span>
						<span class="badge badge-neutral">{track.majorName ?? 'Semua Jurusan'}</span>
					</div>
					<h2>{track.title}</h2>
					{#if track.description}<p>{track.description}</p>{/if}
					<span class="card-cta">Buka track &rarr;</span>
				</a>
			{/each}
		</div>
		<PaginationFooter
			currentPage={data.page}
			totalPages={data.totalPages}
			totalItems={data.total}
			pageSize={data.pageSize}
			onPageChange={goPage}
		/>
	{/if}
{/if}

<style>
	.search-form {
		display: flex;
		gap: 8px;
	}
	.search-input {
		flex: 1;
		padding: 10px 12px;
		border: 1px solid #cbd5e1;
		border-radius: 10px;
		font-size: 13px;
		background: #ffffff;
		min-width: 0;
	}
	.search-btn {
		border: none;
		border-radius: 10px;
		padding: 0 18px;
		font-weight: 700;
		font-size: 13px;
		cursor: pointer;
	}
	.track-grid {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 14px;
	}
	.track-card {
		background: #ffffff;
		border: 1px solid #e2e8f0;
		border-radius: 14px;
		padding: 16px;
		display: flex;
		flex-direction: column;
		gap: 9px;
		text-decoration: none;
		color: inherit;
		transition: box-shadow 150ms ease;
	}
	.track-card:hover {
		box-shadow: 0 10px 24px rgba(15, 23, 42, 0.08);
	}
	.card-chips {
		display: flex;
		gap: 6px;
		flex-wrap: wrap;
	}
	.track-card h2 {
		font-family: var(--font-macro, sans-serif);
		font-size: 15px;
		color: #0f172a;
		line-height: 1.35;
	}
	.track-card p {
		font-size: 12.5px;
		color: #64748b;
		line-height: 1.55;
	}
	.card-cta {
		margin-top: auto;
		font-size: 12px;
		font-weight: 700;
		color: #4338ca;
	}
	@media (max-width: 900px) {
		.track-grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@media (max-width: 640px) {
		.track-grid {
			grid-template-columns: 1fr;
		}
	}
</style>
