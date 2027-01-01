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
		goto(`/tracks?${params.toString()}`);
	}
</script>

<svelte:head>
	<title>Track Pembelajaran - Nesaga Learning</title>
</svelte:head>

<PageHeaderCard
	title="Track Pembelajaran"
	subtitle="Jelajahi track pembelajaran PKL yang dipublikasikan oleh sekolah dan jurusan."
	breadcrumbs={[{ label: 'Beranda', href: '/' }, { label: 'Track Pembelajaran' }]}
/>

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
		title="Belum ada track terpublikasi"
		description="Belum ada track pembelajaran yang cocok atau telah dipublikasikan."
	/>
{:else}
	<div class="track-grid">
		{#each data.items as track (track.id)}
			<a href="/tracks/{track.id}" class="track-card">
				<div class="card-chips">
					<span class="badge badge-primary">{track.schoolName ?? 'Sekolah'}</span>
					<span class="badge badge-neutral">{track.majorName ?? 'Semua Jurusan'}</span>
				</div>
				<h2>{track.title}</h2>
				{#if track.description}
					<p>{track.description}</p>
				{/if}
				<span class="card-cta">Baca track &rarr;</span>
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
		transition: box-shadow 150ms ease, transform 150ms ease;
	}

	.track-card:hover {
		box-shadow: 0 10px 24px rgba(15, 23, 42, 0.08);
		transform: translateY(-1px);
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
		display: -webkit-box;
		-webkit-line-clamp: 3;
		-webkit-box-orient: vertical;
		overflow: hidden;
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
