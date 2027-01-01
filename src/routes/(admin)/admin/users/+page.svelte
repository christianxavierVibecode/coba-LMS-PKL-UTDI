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
	import ConfirmModal from '$lib/components/ui/ConfirmModal.svelte';
	import EmptyState from '$lib/components/ui/EmptyState.svelte';
	import PaginationFooter from '$lib/components/ui/PaginationFooter.svelte';

	let { data } = $props();
	let searchQuery = $state(data.filters.q);
	let roleFilter = $state(data.filters.role);

	let drawerOpen = $state(false);
	let editId = $state('');
	let email = $state('');
	let nama = $state('');
	let role = $state<string | number | null>('MENTOR');
	let password = $state('');
	let isActive = $state(true);
	let saving = $state(false);

	let confirmOpen = $state(false);
	let confirmTarget = $state<{ id: string; nama: string; isActive: boolean } | null>(null);

	const roleOptions = [
		{ value: 'ADMIN', label: 'Admin' },
		{ value: 'MENTOR', label: 'Mentor' }
	];

	function applyFilters(page = 1) {
		const params = new URLSearchParams();
		if (searchQuery.trim()) params.set('q', searchQuery.trim());
		if (roleFilter) params.set('role', roleFilter);
		if (page > 1) params.set('page', String(page));
		goto(`/admin/users?${params.toString()}`, { keepFocus: true });
	}

	function openCreate() {
		editId = '';
		email = '';
		nama = '';
		role = 'MENTOR';
		password = '';
		isActive = true;
		drawerOpen = true;
	}

	function openEdit(u: any) {
		editId = u.id;
		email = u.email;
		nama = u.nama;
		role = u.role;
		password = '';
		isActive = u.isActive;
		drawerOpen = true;
	}

	function askDeactivate(u: any) {
		confirmTarget = u;
		confirmOpen = true;
	}
</script>

<svelte:head>
	<title>Anggota - Admin</title>
</svelte:head>

<PageHeaderCard
	title="Anggota"
	subtitle="Kelola akun admin dan mentor platform."
	breadcrumbs={[{ label: 'Admin', href: '/admin/users' }, { label: 'Anggota' }]}
>
	{#snippet actions()}
		<button type="button" class="btn-primary" onclick={openCreate}>Tambah anggota</button>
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
		<button type="button" class="btn-primary" onclick={() => applyFilters()}>Terapkan</button>
	{/snippet}
</FilterBar>

{#if data.items.length === 0}
	<EmptyState
		title="Belum ada anggota"
		description="Tambahkan admin atau mentor untuk mulai mengelola akses platform."
	/>
{:else}
	<div class="table-wrap">
		<table class="data-table">
			<thead>
				<tr>
					<th>Nama</th>
					<th>Email</th>
					<th>Peran</th>
					<th>Status</th>
					<th>Dibuat</th>
					<th>Aksi</th>
				</tr>
			</thead>
			<tbody>
				{#each data.items as user (user.id)}
					<tr>
						<td><strong>{user.nama}</strong></td>
						<td>{user.email}</td>
						<td><span class="badge badge-primary">{user.role}</span></td>
						<td>
							<span
								class="badge"
								class:badge-live={user.isActive}
								class:badge-neutral={!user.isActive}
							>
								{user.isActive ? 'Aktif' : 'Nonaktif'}
							</span>
						</td>
						<td>{user.createdAt.toLocaleDateString('id-ID')}</td>
						<td>
							<div class="row-actions">
								<button type="button" class="btn-ghost" onclick={() => openEdit(user)}>Edit</button>
								<button type="button" class="btn-danger" onclick={() => askDeactivate(user)}>
									{user.isActive ? 'Nonaktifkan' : 'Aktifkan'}
								</button>
							</div>
						</td>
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

<FormDrawer bind:open={drawerOpen} title={editId ? 'Edit anggota' : 'Tambah anggota'} size="md">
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
					toast.error((result.data as any)?.error ?? 'Gagal menyimpan anggota');
				}
			};
		}}
	>
		{#if editId}<input type="hidden" name="userId" value={editId} />{/if}

		<TextInput
			name="email"
			label="Email"
			type="email"
			required
			bind:value={email}
			disabled={!!editId}
		/>
		<TextInput name="nama" label="Nama lengkap" required bind:value={nama} />

		<CustomSelect
			name="role"
			label="Peran"
			required
			options={roleOptions}
			bind:value={role}
			searchable={false}
		/>

		<TextInput
			name="password"
			label={editId ? 'Password baru (kosongkan jika tidak diubah)' : 'Password'}
			type="password"
			required={!editId}
			bind:value={password}
		/>

		{#if editId}
			<ToggleSwitch
				name="isActive"
				label="Akun aktif"
				bind:checked={isActive}
				onLabel="Aktif"
				offLabel="Nonaktif"
			/>
		{/if}

		<button type="submit" class="btn-primary" disabled={saving}>
			{saving ? 'Menyimpan...' : 'Simpan anggota'}
		</button>
	</form>
</FormDrawer>

<ConfirmModal
	bind:open={confirmOpen}
	title={confirmTarget?.isActive ? 'Nonaktifkan akun?' : 'Aktifkan akun?'}
	message={confirmTarget?.isActive
		? `Akun ${confirmTarget.nama} akan dinonaktifkan dan semua sesinya dihapus.`
		: `Akun ${confirmTarget?.nama ?? ''} akan diaktifkan kembali.`}
	confirmText={confirmTarget?.isActive ? 'Nonaktifkan' : 'Aktifkan'}
	oncancel={() => (confirmOpen = false)}
	onconfirm={async () => {
		if (!confirmTarget) return;
		await fetch(`/admin/users?/${confirmTarget.isActive ? 'deactivate' : 'reactivate'}`, {
			method: 'POST',
			body: new URLSearchParams({ userId: confirmTarget.id })
		});
		confirmOpen = false;
		await invalidateAll();
		toast.success(confirmTarget.isActive ? 'Akun dinonaktifkan' : 'Akun diaktifkan kembali');
	}}
>
	{#snippet children()}{/snippet}
</ConfirmModal>

<style>
	.form-stack {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}

	.row-actions {
		display: flex;
		gap: 6px;
		flex-wrap: wrap;
	}
</style>
