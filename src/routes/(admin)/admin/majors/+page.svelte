<script lang="ts">
	import { goto } from '$app/navigation';
	import { enhance } from '$app/forms';
	import { toast } from '$lib/stores/toast';
	import PageHeaderCard from '$lib/components/ui/PageHeaderCard.svelte';
	import FilterBar from '$lib/components/ui/FilterBar.svelte';
	import FormDrawer from '$lib/components/ui/FormDrawer.svelte';
	import CustomSelect from '$lib/components/ui/CustomSelect.svelte';
	import TextInput from '$lib/components/ui/TextInput.svelte';
	import ToggleSwitch from '$lib/components/ui/ToggleSwitch.svelte';
	import EmptyState from '$lib/components/ui/EmptyState.svelte';

	let { data } = $props();
	let filterSchool = $state<string | number | null>(data.filterSchoolId || null);

	let drawerOpen = $state(false);
	let editId = $state('');
	let schoolId = $state<string | number | null>(null);
	let kode = $state('');
	let nama = $state('');
	let isActive = $state(true);

	let schoolOptions = $derived(data.schools.map((s) => ({ value: s.id, label: s.nama })));

	function applyFilter() {
		const params = new URLSearchParams();
		if (filterSchool) params.set('schoolId', String(filterSchool));
		goto(`/admin/majors?${params.toString()}`, { keepFocus: true });
	}

	function openCreate() {
		editId = '';
		schoolId = data.schools.length === 1 ? data.schools[0].id : null;
		kode = '';
		nama = '';
		isActive = true;
		drawerOpen = true;
	}

	function openEdit(m: any) {
		editId = m.id;
		schoolId = m.schoolId;
		kode = m.kode;
		nama = m.nama;
		isActive = m.isActive;
		drawerOpen = true;
	}
</script>

<svelte:head>
	<title>Jurusan - Admin</title>
</svelte:head>

<PageHeaderCard
	title="Jurusan"
	subtitle="Kelola jurusan pada setiap sekolah."
	breadcrumbs={[{ label: 'Admin', href: '/admin/tracks' }, { label: 'Jurusan' }]}
>
	{#snippet actions()}
		<button type="button" class="btn-primary-gradient" onclick={openCreate}>+ Jurusan Baru</button>
	{/snippet}
</PageHeaderCard>

<FilterBar>
	{#snippet filters()}
		<CustomSelect
			options={schoolOptions}
			value={filterSchool}
			placeholder="Semua Sekolah"
			searchable={false}
			onchange={(v) => {
				filterSchool = v;
				applyFilter();
			}}
		/>
	{/snippet}
</FilterBar>

{#if data.majors.length === 0}
	<EmptyState title="Belum ada jurusan" description="Tambahkan jurusan untuk sekolah yang tersedia." />
{:else}
	<div class="table-wrap">
		<table class="data-table">
			<thead>
				<tr>
					<th>Sekolah</th>
					<th>Kode</th>
					<th>Nama Jurusan</th>
					<th>Status</th>
					<th>Aksi</th>
				</tr>
			</thead>
			<tbody>
				{#each data.majors as major}
					<tr>
						<td>{major.schoolName ?? '-'}</td>
						<td><span class="mono">{major.kode}</span></td>
						<td><strong>{major.nama}</strong></td>
						<td>
							<span class="badge" class:badge-live={major.isActive} class:badge-neutral={!major.isActive}>
								{major.isActive ? 'Aktif' : 'Nonaktif'}
							</span>
						</td>
						<td><button type="button" class="btn-ghost" onclick={() => openEdit(major)}>Edit</button></td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{/if}

<FormDrawer bind:open={drawerOpen} title={editId ? 'Edit Jurusan' : 'Jurusan Baru'} size="sm">
	<form
		method="POST"
		action={editId ? '?/update' : '?/create'}
		class="form-stack"
		use:enhance={() =>
			async ({ result, update }) => {
				await update();
				if (result.type === 'success') {
					toast.success((result.data as any)?.success ?? 'Disimpan');
					drawerOpen = false;
				} else if (result.type === 'failure') {
					toast.error((result.data as any)?.error ?? 'Gagal');
				}
			}}
	>
		{#if editId}<input type="hidden" name="id" value={editId} />{/if}
		{#if data.schools.length === 1}
			<input type="hidden" name="schoolId" value={data.schools[0].id} />
			<div class="field-label">Sekolah: {data.schools[0].nama}</div>
		{:else}
			<CustomSelect
				name="schoolId"
				label="Sekolah"
				required
				options={schoolOptions}
				bind:value={schoolId}
				placeholder="Pilih sekolah"
			/>
		{/if}
		<TextInput name="kode" label="Kode Jurusan" required bind:value={kode} placeholder="TKJ" />
		<TextInput name="nama" label="Nama Jurusan" required bind:value={nama} />
		<ToggleSwitch name="isActive" label="Status Aktif" bind:checked={isActive} onLabel="Aktif" offLabel="Nonaktif" />
		<button type="submit" class="btn-primary-gradient">Simpan</button>
	</form>
</FormDrawer>

<style>
	.form-stack {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
</style>
