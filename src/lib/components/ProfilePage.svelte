<script lang="ts">
	import { enhance } from '$app/forms';
	import PageHeaderCard from '$lib/components/ui/PageHeaderCard.svelte';
	import TextInput from '$lib/components/ui/TextInput.svelte';
	import CustomSelect from '$lib/components/ui/CustomSelect.svelte';

	let {
		data,
		form
	}: {
		data: {
			profile: {
				user: { id: string; nama: string; email: string; role: string };
				studentProfile: { kelas: string | null; jenisKelamin: string | null } | null;
			};
		};
		form: { success?: boolean; error?: string } | null;
	} = $props();

	let nama = $state(data.profile.user.nama);
	let kelas = $state(data.profile.studentProfile?.kelas ?? '');
	let jenisKelamin = $state<string | number | null>(data.profile.studentProfile?.jenisKelamin ?? null);
	let newPassword = $state('');
	let saving = $state(false);

	const genderOptions = [
		{ value: 'Laki-laki', label: 'Laki-laki' },
		{ value: 'Perempuan', label: 'Perempuan' }
	];
</script>

<svelte:head>
	<title>Profil Saya - Nesaga Learning</title>
</svelte:head>

<div class="profile-page">
	<PageHeaderCard
		title="Profil Saya"
		subtitle="Kelola informasi akun dan keamanan Anda."
		breadcrumbs={[{ label: 'Profil Saya' }]}
	/>

	<div class="profile-card">
		{#if form?.success}
			<div class="alert alert-success" role="status">Profil berhasil diperbarui.</div>
		{/if}
		{#if form?.error}
			<div class="alert alert-error" role="alert">{form.error}</div>
		{/if}

		<form
			method="POST"
			class="profile-form"
			use:enhance={() => {
				saving = true;
				return async ({ update }) => {
					await update({ reset: false });
					newPassword = '';
					saving = false;
				};
			}}
		>
			<TextInput name="nama" label="Nama Lengkap" required bind:value={nama} />
			<TextInput name="email" label="Email" type="email" value={data.profile.user.email} disabled />

			{#if data.profile.user.role === 'SISWA'}
				<TextInput
					name="kelas"
					label="Kelas"
					placeholder="Contoh: XI RPL 1"
					bind:value={kelas}
				/>
				<CustomSelect
					name="jenisKelamin"
					label="Jenis Kelamin"
					options={genderOptions}
					bind:value={jenisKelamin}
					placeholder="Pilih jenis kelamin"
					searchable={false}
				/>
			{/if}

			<TextInput
				name="newPassword"
				label="Password Baru (opsional)"
				type="password"
				bind:value={newPassword}
				placeholder="Kosongkan jika tidak ingin mengubah password"
			/>

			<div class="form-actions">
				<button type="submit" class="btn-save" disabled={saving}>
					{saving ? 'Menyimpan...' : 'Simpan Perubahan'}
				</button>
			</div>
		</form>
	</div>
</div>

<style>
	.profile-page {
		display: flex;
		flex-direction: column;
		gap: 20px;
	}

	.profile-card {
		background: #ffffff;
		border: 1px solid #e4e4e7;
		border-radius: 8px;
		padding: 24px;
		max-width: 560px;
		display: flex;
		flex-direction: column;
		gap: 16px;
	}

	.profile-form {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}

	.alert {
		padding: 10px 12px;
		border-radius: 6px;
		font-size: 13px;
		line-height: 1.45;
	}

	.alert-success {
		background: #ecfdf5;
		color: #047857;
		border: 1px solid #a7f3d0;
	}

	.alert-error {
		background: #fff1f2;
		color: #be123c;
		border: 1px solid #fecdd3;
	}

	.form-actions {
		display: flex;
		justify-content: flex-end;
		padding-top: 6px;
	}

	.btn-save {
		background: #18181b;
		color: #ffffff;
		border: none;
		border-radius: 6px;
		padding: 9px 18px;
		font-size: 13px;
		font-weight: 500;
		cursor: pointer;
		transition: background-color 100ms ease-out;
	}

	.btn-save:hover:not(:disabled) {
		background: #27272a;
	}

	.btn-save:disabled {
		opacity: 0.6;
		cursor: not-allowed;
	}
</style>
