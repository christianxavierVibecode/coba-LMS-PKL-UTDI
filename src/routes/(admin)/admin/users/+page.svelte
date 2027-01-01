<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { enhance } from '$app/forms';
	import { toast } from '$lib/stores/toast';
	import PageHeaderCard from '$lib/components/ui/PageHeaderCard.svelte';
	import FilterBar from '$lib/components/ui/FilterBar.svelte';
	import FormDrawer from '$lib/components/ui/FormDrawer.svelte';
	import CustomSelect from '$lib/components/ui/CustomSelect.svelte';
	import TextInput from '$lib/components/ui/TextInput.svelte';
	import ToggleSwitch from '$lib/components/ui/ToggleSwitch.svelte';
	import EmptyState from '$lib/components/ui/EmptyState.svelte';
	import PaginationFooter from '$lib/components/ui/PaginationFooter.svelte';

	let { data } = $props();
	let searchQuery = $state(data.filters.q);
	let roleFilter = $state(data.filters.role);
	let schoolFilter = $state<string | number | null>(data.filters.schoolId || null);

	let drawerOpen = $state(false);
	let editId = $state('');
	let email = $state('');
	let nama = $state('');
	let role = $state<string | number | null>('SISWA');
	let schoolId = $state<string | number | null>(null);
	let nim = $state('');
	let password = $state('');
	let majorId = $state<string | number | null>(null);
	let kelas = $state('');
	let nisn = $state('');
	let jenisKelamin = $state<string | number | null>(null);
	let isActive = $state(true);
	let saving = $state(false);

	let schoolOptions = $derived(data.schools.map((s: any) => ({ value: s.id, label: s.nama })));
	let editMajorOptions = $derived(
		data.majors
			.filter((m: any) => String(m.schoolId) === String(schoolId))
			.map((m: any) => ({ value: m.id, label: m.nama }))
	);
	const roleOptions = [
		{ value: 'ADMIN', label: 'Admin' },
		{ value: 'MENTOR', label: 'Mentor' },
		{ value: 'SISWA', label: 'Siswa' }
	];
	const genderOptions = [
		{ value: 'Laki-laki', label: 'Laki-laki' },
		{ value: 'Perempuan', label: 'Perempuan' }
	];

	function applyFilters(page = 1) {
		const params = new URLSearchParams();
		if (searchQuery.trim()) params.set('q', searchQuery.trim());
		if (roleFilter) params.set('role', roleFilter);
		if (schoolFilter) params.set('schoolId', String(schoolFilter));
		if (page > 1) params.set('page', String(page));
		goto(`/admin/users?${params.toString()}`, { keepFocus: true });
	}

	function openCreate() {
		editId = '';
		email = '';
		nama = '';
		role = 'SISWA';
		schoolId = data.schools.length === 1 ? data.schools[0].id : null;
		nim = '';
		password = '';
		majorId = null;
		kelas = '';
		nisn = '';
		jenisKelamin = null;
		isActive = true;
		drawerOpen = true;
	}

	function openEdit(u: any) {
		editId = u.id;
		email = u.email;
		nama = u.nama;
		role = u.role;
		schoolId = u.schoolId ?? u.profileSchoolId ?? null;
		nim = u.nim ?? '';
		password = '';
		majorId = u.majorId ?? null;
		kelas = u.kelas ?? '';
		nisn = u.nisn ?? '';
		jenisKelamin = u.jenisKelamin ?? null;
		isActive = u.isActive;
		drawerOpen = true;
	}
</script>

<svelte:head>
	<title>Pengguna - Admin</title>
</svelte:head>

<PageHeaderCard
	title="Pengguna"
	subtitle="Kelola akun admin, mentor, dan siswa di seluruh sekolah."
	breadcrumbs={[{ label: 'Admin', href: '/admin/tracks' }, { label: 'Pengguna' }]}
>
	{#snippet actions()}
		<button type="button" class="btn-primary" onclick={openCreate}>Tambah pengguna</button>
	{/snippet}
</PageHeaderCard>

<FilterBar>
	{#snippet search()}
		<input
			class="field-input"
			type="search"
			placeholder="Cari nama atau email..."
			bind:value={searchQuery}
			onkeydown={(e) => e.key === 'Enter' && applyFilters()}
		/>
	{/snippet}
	{#snippet filters()}
		<CustomSelect
			options={roleOptions}
			value={roleFilter || null}
			placeholder="Semua peran"
			searchable={false}
			onchange={(v) => (roleFilter = v ? String(v) : '')}
		/>
		{#if data.isPlatformAdmin}
			<CustomSelect
				options={schoolOptions}
				value={schoolFilter}
				placeholder="Semua sekolah"
				searchable={false}
				onchange={(v) => (schoolFilter = v)}
			/>
		{/if}
		<button type="button" class="btn-primary" onclick={() => applyFilters()}>Terapkan</button>
	{/snippet}
</FilterBar>

{#if data.items.length === 0}
	<EmptyState title="Belum ada pengguna" description="Tambahkan pengguna untuk mulai mengelola akses platform." />
{:else}
	<div class="table-wrap">
		<table class="data-table">
			<thead>
				<tr>
					<th>Nama</th>
					<th>Email</th>
					<th>Peran</th>
					<th>Sekolah</th>
					<th>Jurusan</th>
					<th>Status</th>
					<th>Aksi</th>
				</tr>
			</thead>
			<tbody>
				{#each data.items as user (user.id)}
					<tr>
						<td><strong>{user.nama}</strong></td>
						<td>{user.email}</td>
						<td><span class="badge badge-primary">{user.role}</span></td>
						<td>{user.schoolName ?? '-'}</td>
						<td>{user.majorName ?? (user.role === 'SISWA' ? 'Semua jurusan' : '-')}</td>
						<td>
							<span class="badge" class:badge-live={user.isActive} class:badge-neutral={!user.isActive}>
								{user.isActive ? 'Aktif' : 'Nonaktif'}
							</span>
						</td>
						<td><button type="button" class="btn-ghost" onclick={() => openEdit(user)}>Edit</button></td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>

	<PaginationFooter
		currentPage={data.page}
		totalPages={data.totalPages}
		totalItems={data.total}
		pageSize={data.pageSize}
		onPageChange={(p) => applyFilters(p)}
	/>
{/if}

<FormDrawer
	bind:open={drawerOpen}
	title={editId ? 'Edit pengguna' : 'Tambah pengguna'}
	size="md"
>
	<form
		method="POST"
		action={editId ? '?/update' : '?/create'}
		class="form-stack"
		use:enhance={() => {
			saving = true;
			return async ({ result, update }) => {
				await update();
				saving = false;
				if (result.type === 'success') {
					toast.success((result.data as any)?.success ?? 'Disimpan');
					drawerOpen = false;
					await invalidateAll();
				} else if (result.type === 'failure') {
					toast.error((result.data as any)?.error ?? 'Gagal menyimpan pengguna');
				}
			};
		}}
	>
		{#if editId}<input type="hidden" name="userId" value={editId} />{/if}

		{#if !editId}
			<TextInput name="email" label="Email" type="email" required bind:value={email} />
		{:else}
			<TextInput name="emailDisplay" label="Email" bind:value={email} disabled />
		{/if}
		<TextInput name="nama" label="Nama lengkap" required bind:value={nama} />

		<div class="two-col">
			<CustomSelect
				name="role"
				label="Peran"
				required
				options={roleOptions}
				bind:value={role}
				searchable={false}
				onchange={() => (majorId = null)}
			/>
			{#if data.schools.length === 1}
				<input type="hidden" name="schoolId" value={data.schools[0].id} />
				<div class="field-hint">Sekolah: {data.schools[0].nama}</div>
			{:else}
				<CustomSelect
					name="schoolId"
					label="Sekolah"
					required
					options={schoolOptions}
					bind:value={schoolId}
					placeholder="Pilih sekolah"
					onchange={() => (majorId = null)}
				/>
			{/if}
		</div>

		{#if role === 'SISWA'}
			<div class="two-col">
				<TextInput name="nim" label="NIM (opsional)" bind:value={nim} />
				<TextInput name="nisn" label="NISN (opsional)" bind:value={nisn} />
			</div>
			<div class="two-col">
				<CustomSelect
					name="majorId"
					label="Jurusan (opsional)"
					options={editMajorOptions}
					bind:value={majorId}
					placeholder="Semua jurusan"
				/>
				<CustomSelect
					name="jenisKelamin"
					label="Jenis kelamin (opsional)"
					options={genderOptions}
					bind:value={jenisKelamin}
					placeholder="Pilih"
					searchable={false}
				/>
			</div>
			<TextInput name="kelas" label="Kelas (opsional)" bind:value={kelas} placeholder="XI TKJ 1" />
		{/if}

		<TextInput
			name="password"
			label={editId ? 'Password baru (kosongkan jika tidak diubah)' : 'Password'}
			type="password"
			required={!editId}
			bind:value={password}
		/>

		{#if editId}
			<ToggleSwitch name="isActive" label="Akun aktif" bind:checked={isActive} onLabel="Aktif" offLabel="Nonaktif" />
		{/if}

		<button type="submit" class="btn-primary" disabled={saving}>
			{saving ? 'Menyimpan...' : 'Simpan pengguna'}
		</button>
	</form>
</FormDrawer>

<style>
	.form-stack {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}

	.two-col {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 10px;
		align-items: end;
	}

	.field-hint {
		font-family: var(--font-body);
		font-size: 12px;
		line-height: 16px;
		color: var(--muted);
		padding: 9px 10px;
		background: var(--surface-sidebar);
		border: 1px solid var(--border);
		border-radius: 6px;
	}

	@media (max-width: 560px) {
		.two-col {
			grid-template-columns: 1fr;
		}
	}
</style>
