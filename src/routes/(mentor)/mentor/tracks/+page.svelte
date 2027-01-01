<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { enhance } from '$app/forms';
	import { toast } from '$lib/stores/toast';
	import PageHeaderCard from '$lib/components/ui/PageHeaderCard.svelte';
	import FilterBar from '$lib/components/ui/FilterBar.svelte';
	import FormDrawer from '$lib/components/ui/FormDrawer.svelte';
	import ConfirmModal from '$lib/components/ui/ConfirmModal.svelte';
	import CustomSelect from '$lib/components/ui/CustomSelect.svelte';
	import TextInput from '$lib/components/ui/TextInput.svelte';
	import TextArea from '$lib/components/ui/TextArea.svelte';
	import EmptyState from '$lib/components/ui/EmptyState.svelte';
	import PaginationFooter from '$lib/components/ui/PaginationFooter.svelte';

	let { data } = $props();
	let searchQuery = $state(data.filters.q);
	let majorFilter = $state<string | number | null>(data.filters.majorId || null);
	let statusFilter = $state<string | number | null>(data.filters.status || 'all');

	let drawerOpen = $state(false);
	let createMajorId = $state<string | number | null>(null);
	let createTitle = $state('');
	let createDesc = $state('');
	let creating = $state(false);

	let deleteTarget = $state<{ id: string; title: string } | null>(null);
	let deleteForm = $state<HTMLFormElement | null>(null);

	let majorOptions = $derived(data.majors.map((m) => ({ value: m.id, label: m.nama })));
	const statusOptions = [
		{ value: 'all', label: 'Semua Status' },
		{ value: 'published', label: 'Dipublikasikan' },
		{ value: 'draft', label: 'Draft' }
	];

	function applyFilters(page = 1) {
		const params = new URLSearchParams();
		if (searchQuery.trim()) params.set('q', searchQuery.trim());
		if (majorFilter) params.set('majorId', String(majorFilter));
		if (statusFilter && statusFilter !== 'all') params.set('status', String(statusFilter));
		if (page > 1) params.set('page', String(page));
		goto(`/mentor/tracks?${params.toString()}`, { keepFocus: true });
	}
</script>

<svelte:head>
	<title>Track Belajar - Mentor</title>
</svelte:head>

<PageHeaderCard
	title="Track Belajar"
	subtitle="Kelola track pembelajaran untuk sekolah dan jurusan Anda."
	breadcrumbs={[{ label: 'Mentor', href: '/mentor/tracks' }, { label: 'Track Belajar' }]}
>
	{#snippet actions()}
		<button type="button" class="btn-primary-gradient" onclick={() => (drawerOpen = true)}>
			+ Track Baru
		</button>
	{/snippet}
</PageHeaderCard>

<FilterBar>
	{#snippet search()}
		<input
			class="field-input"
			type="search"
			placeholder="Cari judul track..."
			bind:value={searchQuery}
			onkeydown={(e) => e.key === 'Enter' && applyFilters()}
		/>
	{/snippet}
	{#snippet filters()}
		<CustomSelect
			options={majorOptions}
			value={majorFilter}
			placeholder="Semua Jurusan"
			searchable={false}
			onchange={(v) => (majorFilter = v)}
		/>
		<CustomSelect
			options={statusOptions}
			value={statusFilter}
			placeholder="Semua Status"
			searchable={false}
			onchange={(v) => (statusFilter = v ?? 'all')}
		/>
		<button type="button" class="btn-primary-gradient" onclick={() => applyFilters()}>Terapkan</button>
	{/snippet}
</FilterBar>

{#if data.items.length === 0}
	<EmptyState
		title="Belum ada track"
		description="Buat track pertama untuk mulai menyusun fase dan materi pembelajaran."
		actionText="Buat Track"
		onAction={() => (drawerOpen = true)}
	/>
{:else}
	<div class="track-grid">
		{#each data.items as track (track.id)}
			<div class="track-card">
				<div class="card-top">
					<span class="badge" class:badge-live={track.isPublished} class:badge-neutral={!track.isPublished}>
						{track.isPublished ? 'Dipublikasikan' : 'Draft'}
					</span>
					<span class="badge badge-neutral">{track.majorName ?? 'Semua Jurusan'}</span>
				</div>
				<a href="/mentor/tracks/{track.id}" class="track-link">{track.title}</a>
				{#if track.description}
					<p class="track-desc">{track.description}</p>
				{/if}
				<div class="card-actions">
					<a href="/mentor/tracks/{track.id}" class="btn-ghost">Kelola</a>
					<form
						method="POST"
						action="?/togglePublish"
						use:enhance={() =>
							async ({ result, update }) => {
								await update();
								if (result.type === 'success') toast.success((result.data as any)?.success ?? 'Berhasil');
								if (result.type === 'failure') toast.error((result.data as any)?.error ?? 'Gagal');
							}}
					>
						<input type="hidden" name="trackId" value={track.id} />
						<input type="hidden" name="publish" value={track.isPublished ? 'false' : 'true'} />
						<button type="submit" class="btn-ghost">
							{track.isPublished ? 'Jadikan Draft' : 'Publikasikan'}
						</button>
					</form>
					<button
						type="button"
						class="btn-ghost danger"
						onclick={() => (deleteTarget = { id: track.id, title: track.title })}
					>
						Hapus
					</button>
					<form method="POST" action="?/delete" bind:this={deleteForm} use:enhance={() => async ({ result, update }) => {
						await update();
						if (result.type === 'success') toast.success((result.data as any)?.success ?? 'Dihapus');
						if (result.type === 'failure') toast.error((result.data as any)?.error ?? 'Gagal');
					}}>
						<input type="hidden" name="trackId" value={deleteTarget?.id ?? ''} />
					</form>
				</div>
			</div>
		{/each}
	</div>

	<PaginationFooter
		currentPage={data.page}
		totalPages={data.totalPages}
		totalItems={data.total}
		pageSize={data.pageSize}
		onPageChange={(p) => applyFilters(p)}
	/>
{/if}

<FormDrawer bind:open={drawerOpen} title="Track Baru" subtitle="Buat track pembelajaran baru">
	<form
		method="POST"
		action="?/create"
		class="form-stack"
		use:enhance={() => {
			creating = true;
			return async ({ result, update }) => {
				await update();
				creating = false;
				if (result.type === 'success') {
					toast.success((result.data as any)?.success ?? 'Track dibuat');
					drawerOpen = false;
					createTitle = '';
					createDesc = '';
					await invalidateAll();
				} else if (result.type === 'failure') {
					toast.error((result.data as any)?.error ?? 'Gagal membuat track');
				}
			};
		}}
	>
		<CustomSelect
			name="majorId"
			label="Jurusan (opsional)"
			options={majorOptions}
			bind:value={createMajorId}
			placeholder="Semua jurusan"
		/>
		<TextInput name="title" label="Judul Track" required bind:value={createTitle} />
		<TextArea name="description" label="Deskripsi" bind:value={createDesc} />
		<button type="submit" class="btn-primary-gradient" disabled={creating}>
			{creating ? 'Menyimpan...' : 'Simpan Track'}
		</button>
	</form>
</FormDrawer>

<ConfirmModal
	open={!!deleteTarget}
	title="Hapus track?"
	message={`Track "${deleteTarget?.title ?? ''}" beserta seluruh fase, sub-fase, dan materinya akan dihapus permanen.`}
	confirmText="Ya, Hapus"
	oncancel={() => (deleteTarget = null)}
	onconfirm={() => {
		deleteForm?.requestSubmit();
		deleteTarget = null;
	}}
/>

<style>
	.track-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12px;
	}

	.track-card {
		background: #ffffff;
		border: 1px solid #e2e8f0;
		border-radius: 12px;
		padding: 14px;
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.card-top {
		display: flex;
		gap: 6px;
		flex-wrap: wrap;
	}

	.track-link {
		font-family: var(--font-macro, sans-serif);
		font-weight: 700;
		font-size: 15px;
		color: #0f172a;
		text-decoration: none;
	}

	.track-link:hover {
		color: #4338ca;
	}

	.track-desc {
		font-size: 12.5px;
		color: #64748b;
		line-height: 1.5;
	}

	.card-actions {
		display: flex;
		gap: 6px;
		flex-wrap: wrap;
		margin-top: auto;
	}

	.btn-ghost.danger {
		color: #b91c1c;
		border-color: #fecaca;
	}

	.form-stack {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}

	@media (max-width: 700px) {
		.track-grid {
			grid-template-columns: 1fr;
		}
	}
</style>
