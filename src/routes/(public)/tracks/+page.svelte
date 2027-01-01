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

<div class="tracks-page">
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
		<button type="submit" class="search-btn">Cari</button>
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
						<span class="pill pill-school">{track.schoolName ?? 'Sekolah'}</span>
						<span class="pill pill-major">{track.majorName ?? 'Semua Jurusan'}</span>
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
</div>

<style>
	.tracks-page {
		display: flex;
		flex-direction: column;
		gap: 20px;
	}

	.search-form {
		display: flex;
		gap: 8px;
	}

	.search-input {
		flex: 1;
		padding: 9px 12px;
		border: 1px solid #e4e4e7;
		border-radius: 6px;
		font-size: 13px;
		color: #18181b;
		background: #ffffff;
		min-width: 0;
		transition: border-color 100ms ease-out;
	}

	.search-input::placeholder {
		color: #71717a;
	}

	.search-input:focus {
		outline: none;
		border-color: #18181b;
	}

	.search-btn {
		border: none;
		border-radius: 6px;
		padding: 0 18px;
		background: #18181b;
		color: #ffffff;
		font-weight: 500;
		font-size: 13px;
		cursor: pointer;
		transition: background-color 100ms ease-out;
	}

	.search-btn:hover {
		background: #27272a;
	}

	.track-grid {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 16px;
	}

	.track-card {
		background: #ffffff;
		border: 1px solid #e4e4e7;
		border-radius: 8px;
		padding: 20px;
		display: flex;
		flex-direction: column;
		gap: 10px;
		text-decoration: none;
		color: inherit;
		transition: border-color 100ms ease-out, background-color 100ms ease-out;
	}

	.track-card:hover {
		border-color: #d4d4d8;
		background: #fafafa;
	}

	.card-chips {
		display: flex;
		gap: 6px;
		flex-wrap: wrap;
	}

	.pill {
		display: inline-flex;
		align-items: center;
		font-size: 11.5px;
		font-weight: 500;
		padding: 3px 9px;
		border-radius: 9999px;
		line-height: 1.3;
	}

	.pill-school {
		background: #f4f4f5;
		color: #18181b;
		border: 1px solid #e4e4e7;
	}

	.pill-major {
		background: #ffffff;
		color: #52525b;
		border: 1px solid #e4e4e7;
	}

	.track-card h2 {
		font-size: 15px;
		font-weight: 600;
		color: #18181b;
		line-height: 1.4;
		margin: 0;
	}

	.track-card p {
		font-size: 13px;
		color: #52525b;
		line-height: 1.55;
		margin: 0;
		display: -webkit-box;
		-webkit-line-clamp: 3;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}

	.card-cta {
		margin-top: auto;
		padding-top: 6px;
		font-size: 12.5px;
		font-weight: 500;
		color: #18181b;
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
