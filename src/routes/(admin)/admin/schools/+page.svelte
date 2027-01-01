<script lang="ts">
	import { enhance } from '$app/forms';
	import { toast } from '$lib/stores/toast';
	import PageHeaderCard from '$lib/components/ui/PageHeaderCard.svelte';
	import FormDrawer from '$lib/components/ui/FormDrawer.svelte';
	import TextInput from '$lib/components/ui/TextInput.svelte';
	import EmptyState from '$lib/components/ui/EmptyState.svelte';

	let { data } = $props();
	let drawerOpen = $state(false);
	let editId = $state('');
	let nama = $state('');
	let npsn = $state('');
	let kota = $state('');

	function openCreate() {
		editId = '';
		nama = '';
		npsn = '';
		kota = '';
		drawerOpen = true;
	}

	function openEdit(s: any) {
		editId = s.id;
		nama = s.nama;
		npsn = s.npsn ?? '';
		kota = s.kota ?? '';
		drawerOpen = true;
	}
</script>

<svelte:head>
	<title>Sekolah - Admin</title>
</svelte:head>

<PageHeaderCard
	title="Sekolah"
	subtitle="Kelola data sekolah pada platform multi-sekolah."
	breadcrumbs={[{ label: 'Admin', href: '/admin/tracks' }, { label: 'Sekolah' }]}
>
	{#snippet actions()}
		{#if data.isPlatformAdmin}
			<button type="button" class="btn-primary-gradient" onclick={openCreate}>+ Sekolah Baru</button>
		{/if}
	{/snippet}
</PageHeaderCard>

{#if data.schools.length === 0}
	<EmptyState title="Belum ada sekolah" description="Tambahkan sekolah pertama untuk mulai menggunakan platform." />
{:else}
	<div class="table-wrap">
		<table class="data-table">
			<thead>
				<tr>
					<th>Nama Sekolah</th>
					<th>NPSN</th>
					<th>Kota</th>
					<th>Aksi</th>
				</tr>
			</thead>
			<tbody>
				{#each data.schools as school}
					<tr>
						<td><strong>{school.nama}</strong></td>
						<td>{school.npsn ?? '-'}</td>
						<td>{school.kota ?? '-'}</td>
						<td>
							<button type="button" class="btn-ghost" onclick={() => openEdit(school)}>Edit</button>
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{/if}

<FormDrawer
	bind:open={drawerOpen}
	title={editId ? 'Edit Sekolah' : 'Sekolah Baru'}
	size="sm"
>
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
		<TextInput name="nama" label="Nama Sekolah" required bind:value={nama} />
		<TextInput name="npsn" label="NPSN (opsional)" bind:value={npsn} />
		<TextInput name="kota" label="Kota (opsional)" bind:value={kota} />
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
