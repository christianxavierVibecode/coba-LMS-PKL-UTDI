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
	let schoolFilter = $state<string | number | null>(data.filters.schoolId || null);
	let majorFilter = $state<string | number | null>(data.filters.majorId || null);
	let statusFilter = $state(data.filters.status);

	let drawerOpen = $state(false);
	let createSchoolId = $state<string | number | null>(null);
	let createMajorId = $state<string | number | null>(null);
	let createTitle = $state('');
	let createDesc = $state('');
	let creating = $state(false);

	let deleteTarget = $state<{ id: string; title: string } | null>(null);
	let deleteForm = $state<HTMLFormElement | null>(null);

	let schoolOptions = $derived(data.schools.map((s) => ({ value: s.id, label: s.nama })));
	let filterMajorOptions = $derived(
		(data.filters.schoolId
			? data.majors.filter((m) => m.schoolId === data.filters.schoolId)
			: data.majors
		).map((m) => ({ value: m.id, label: m.nama }))
	);
	let createMajorOptions = $derived(
		data.majors
			.filter((m) => String(m.schoolId) === String(createSchoolId))
			.map((m) => ({ value: m.id, label: m.nama }))
	);

	function applyFilters(page = 1) {
		const params = new URLSearchParams();
		if (searchQuery.trim()) params.set('q', searchQuery.trim());
		if (schoolFilter) params.set('schoolId', String(schoolFilter));
		if (majorFilter) params.set('majorId', String(majorFilter));
		if (statusFilter && statusFilter !== 'all') params.set('status', statusFilter);
		if (page > 1) params.set('page', String(page));
		goto(`/admin/tracks?${params.toString()}`, { keepFocus: true });
	}
</script>

<svelte:head>
	<title>Track Belajar - Admin</title>
</svelte:head>

<PageHeaderCard
	title="Track Belajar"
	subtitle="Kelola track pembelajaran untuk seluruh sekolah dan jurusan."
	breadcrumbs={[{ label: 'Admin', href: '/admin/tracks' }, { label: 'Track Belajar' }]}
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
			options={schoolOptions}
			value={schoolFilter}
			placeholder="Semua Sekolah"
			searchable={false}
			onchange={(v) => {
				schoolFilter = v;
				majorFilter = null;
			}}
		/>
		<CustomSelect
			options={filterMajorOptions}
			value={majorFilter}
			placeholder="Semua Jurusan"
			searchable={false}
			onchange={(v) => (majorFilter = v)}
		/>
		<select class="field-input" bind:value={statusFilter} aria-label="Status">
			<option value="all">Semua Status</option>
			<option value="published">Dipublikasikan</option>
			<option value="draft">Draft</option>
		</select>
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
					<span class="badge badge-neutral">{track.schoolName ?? '-'}</span>
				</div>
				<a href="/admin/tracks/{track.id}" class="track-link">{track.title}</a>
				<p class="track-meta">{track.majorName ?? 'Semua Jurusan'}</p>
				{#if track.description}
					<p class="track-desc">{track.description}</p>
				{/if}
				<div class="card-actions">
					<a href="/admin/tracks/{track.id}" class="btn-ghost">Kelola</a>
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
		{#if data.schools.length > 1 || !data.schools.length}
			<CustomSelect
				name="schoolId"
				label="Sekolah"
				required
				options={schoolOptions}
				bind:value={createSchoolId}
				placeholder="Pilih sekolah"
			/>
		{:else if data.schools.length === 1}
			<input type="hidden" name="schoolId" value={data.schools[0].id} />
			<div class="field-label">Sekolah: {data.schools[0].nama}</div>
		{/if}
		<CustomSelect
			name="majorId"
			label="Jurusan (opsional)"
			options={createMajorOptions}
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
