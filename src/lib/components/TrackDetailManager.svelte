<script lang="ts">
	import { goto } from '$app/navigation';
	import { enhance } from '$app/forms';
	import { toast } from '$lib/stores/toast';
	import PageHeaderCard from '$lib/components/ui/PageHeaderCard.svelte';
	import FormDrawer from '$lib/components/ui/FormDrawer.svelte';
	import ConfirmModal from '$lib/components/ui/ConfirmModal.svelte';
	import CustomSelect from '$lib/components/ui/CustomSelect.svelte';
	import TextInput from '$lib/components/ui/TextInput.svelte';
	import TextArea from '$lib/components/ui/TextArea.svelte';

	let {
		trackData,
		majors = [],
		basePath
	}: {
		trackData: any;
		majors?: Array<{ id: string; nama: string }>;
		basePath: string;
	} = $props();

	let track = $derived(trackData.track);
	let phases = $derived(trackData.phases ?? []);

	let editOpen = $state(false);
	let editTitle = $state('');
	let editDesc = $state('');
	let editMajorId = $state<string | number | null>(null);

	let phaseDrawer = $state({
		open: false,
		mode: 'create' as 'create' | 'edit',
		id: '',
		title: '',
		description: '',
		parentId: ''
	});
	let subDrawer = $state({
		open: false,
		mode: 'create' as 'create' | 'edit',
		id: '',
		title: '',
		description: '',
		parentId: ''
	});

	let confirmState = $state<{
		open: boolean;
		action: string;
		title: string;
		message: string;
		payload: Record<string, string>;
	}>({ open: false, action: '', title: '', message: '', payload: {} });
	let confirmForm = $state<HTMLFormElement | null>(null);

	let majorOptions = $derived(majors.map((m) => ({ value: m.id, label: m.nama })));

	function enhanceHandler(after?: () => void) {
		return () => {
			return async ({ result, update }: any) => {
				if (result.type === 'redirect') {
					await goto(result.location);
					return;
				}
				await update();
				if (result.type === 'success') {
					toast.success(result.data?.success ?? 'Berhasil');
					after?.();
				} else if (result.type === 'failure') {
					const err = result.data as any;
					toast.error(err?.error ?? 'Terjadi kesalahan');
				}
			};
		};
	}

	function swappedIds(items: Array<{ id: string }>, index: number, dir: -1 | 1): string | null {
		const arr = items.map((i) => i.id);
		const target = index + dir;
		if (target < 0 || target >= arr.length) return null;
		[arr[index], arr[target]] = [arr[target], arr[index]];
		return arr.join(',');
	}

	function openEditTrack() {
		editTitle = track.title;
		editDesc = track.description ?? '';
		editMajorId = track.majorId ?? null;
		editOpen = true;
	}

	function openPhaseDrawer(mode: 'create' | 'edit', phase?: any) {
		phaseDrawer = {
			open: true,
			mode,
			id: phase?.id ?? '',
			title: phase?.title ?? '',
			description: phase?.description ?? '',
			parentId: ''
		};
	}

	function openSubDrawer(mode: 'create' | 'edit', parentId: string, sub?: any) {
		subDrawer = {
			open: true,
			mode,
			id: sub?.id ?? '',
			title: sub?.title ?? '',
			description: sub?.description ?? '',
			parentId
		};
	}

	function askDelete(action: string, title: string, message: string, payload: Record<string, string>) {
		confirmState = { open: true, action, title, message, payload };
	}

	function submitConfirm() {
		const form = confirmForm;
		if (!form) return;
		confirmState = { ...confirmState, open: false };
		form.requestSubmit();
	}
</script>

<PageHeaderCard
	title={track.title}
	subtitle={track.description || 'Belum ada deskripsi.'}
	breadcrumbs={[{ label: 'Track Belajar', href: basePath }, { label: track.title }]}
>
	{#snippet badges()}
		<span class="badge" class:badge-live={track.isPublished} class:badge-neutral={!track.isPublished}>
			{track.isPublished ? 'Dipublikasikan' : 'Draft'}
		</span>
		<span class="badge badge-primary">{trackData.schoolName ?? '-'}</span>
		<span class="badge badge-neutral">{trackData.majorName ?? 'Semua Jurusan'}</span>
	{/snippet}
	{#snippet actions()}
		<button type="button" class="btn-primary-gradient" onclick={openEditTrack}>Edit Track</button>
		<form method="POST" action="?/togglePublish" use:enhance={enhanceHandler()}>
			<input type="hidden" name="publish" value={track.isPublished ? 'false' : 'true'} />
			<button type="submit" class="btn-ghost">
				{track.isPublished ? 'Jadikan Draft' : 'Publikasikan'}
			</button>
		</form>
		<button
			type="button"
			class="btn-ghost danger"
			onclick={() =>
				askDelete(
					'deleteTrack',
					'Hapus track?',
					'Track beserta seluruh fase, sub-fase, dan materinya akan dihapus permanen.',
					{}
				)}
		>
			Hapus Track
		</button>
	{/snippet}
</PageHeaderCard>

{#if phases.length === 0}
	<div class="empty-box">Belum ada fase. Mulai dengan menambahkan fase pembelajaran pertama.</div>
{/if}

{#each phases as phase, pIdx (phase.id)}
	<section class="phase-block">
		<header class="phase-head">
			<div>
				<span class="phase-label">Fase {pIdx + 1}</span>
				<h2>{phase.title}</h2>
				{#if phase.description}<p>{phase.description}</p>{/if}
			</div>
			<div class="row-actions">
				{#if swappedIds(phases, pIdx, -1)}
					<form method="POST" action="?/reorderPhases" use:enhance={enhanceHandler()}>
						<input type="hidden" name="ids" value={swappedIds(phases, pIdx, -1)} />
						<button class="btn-icon" title="Naik" aria-label="Naikkan fase">&#9650;</button>
					</form>
				{/if}
				{#if swappedIds(phases, pIdx, 1)}
					<form method="POST" action="?/reorderPhases" use:enhance={enhanceHandler()}>
						<input type="hidden" name="ids" value={swappedIds(phases, pIdx, 1)} />
						<button class="btn-icon" title="Turun" aria-label="Turunkan fase">&#9660;</button>
					</form>
				{/if}
				<button class="btn-ghost" type="button" onclick={() => openPhaseDrawer('edit', phase)}>Edit</button>
				<button class="btn-ghost" type="button" onclick={() => openSubDrawer('create', phase.id)}>
					+ Sub-Fase
				</button>
				<button
					class="btn-ghost danger"
					type="button"
					onclick={() =>
						askDelete(
							'deletePhase',
							'Hapus fase?',
							`Fase "${phase.title}" beserta sub-fase dan materinya akan dihapus.`,
							{ phaseId: phase.id }
						)}
				>
					Hapus
				</button>
			</div>
		</header>

		{#each phase.subPhases as sub, sIdx (sub.id)}
			<div class="sub-block">
				<div class="sub-head">
					<div>
						<h3>{sub.title}</h3>
						{#if sub.description}<p>{sub.description}</p>{/if}
					</div>
					<div class="row-actions">
						{#if swappedIds(phase.subPhases, sIdx, -1)}
							<form method="POST" action="?/reorderSubPhases" use:enhance={enhanceHandler()}>
								<input type="hidden" name="ids" value={swappedIds(phase.subPhases, sIdx, -1)} />
								<input type="hidden" name="phaseId" value={phase.id} />
								<button class="btn-icon" title="Naik" aria-label="Naikkan sub-fase">&#9650;</button>
							</form>
						{/if}
						{#if swappedIds(phase.subPhases, sIdx, 1)}
							<form method="POST" action="?/reorderSubPhases" use:enhance={enhanceHandler()}>
								<input type="hidden" name="ids" value={swappedIds(phase.subPhases, sIdx, 1)} />
								<input type="hidden" name="phaseId" value={phase.id} />
								<button class="btn-icon" title="Turun" aria-label="Turunkan sub-fase">&#9660;</button>
							</form>
						{/if}
						<button class="btn-ghost" type="button" onclick={() => openSubDrawer('edit', phase.id, sub)}>Edit</button>
						<button
							class="btn-ghost danger"
							type="button"
							onclick={() =>
								askDelete(
									'deleteSubPhase',
									'Hapus sub-fase?',
									`Sub-fase "${sub.title}" beserta materinya akan dihapus.`,
									{ subPhaseId: sub.id }
								)}
						>
							Hapus
						</button>
					</div>
				</div>

				{#each sub.materials as material, mIdx (material.id)}
					<div class="material-row">
						<a href="{basePath}/{track.id}/materials/{material.id}" class="material-title">
							{material.title}
						</a>
						<div class="row-actions">
							{#if swappedIds(sub.materials, mIdx, -1)}
								<form method="POST" action="?/reorderMaterials" use:enhance={enhanceHandler()}>
									<input type="hidden" name="ids" value={swappedIds(sub.materials, mIdx, -1)} />
									<input type="hidden" name="subPhaseId" value={sub.id} />
									<button class="btn-icon" title="Naik" aria-label="Naikkan materi">&#9650;</button>
								</form>
							{/if}
							{#if swappedIds(sub.materials, mIdx, 1)}
								<form method="POST" action="?/reorderMaterials" use:enhance={enhanceHandler()}>
									<input type="hidden" name="ids" value={swappedIds(sub.materials, mIdx, 1)} />
									<input type="hidden" name="subPhaseId" value={sub.id} />
									<button class="btn-icon" title="Turun" aria-label="Turunkan materi">&#9660;</button>
								</form>
							{/if}
							<a class="btn-ghost" href="{basePath}/{track.id}/materials/{material.id}">Buka</a>
							<button
								class="btn-ghost danger"
								type="button"
								onclick={() =>
									askDelete(
										'deleteMaterial',
										'Hapus materi?',
										`Materi "${material.title}" akan dihapus permanen.`,
										{ materialId: material.id }
									)}
							>
								Hapus
							</button>
						</div>
					</div>
				{/each}

				<form method="POST" action="?/createMaterial" class="inline-add" use:enhance={enhanceHandler()}>
					<input type="hidden" name="subPhaseId" value={sub.id} />
					<input type="text" name="title" placeholder="Judul materi baru..." required class="mini-input" />
					<button type="submit" class="btn-primary-gradient mini-btn">+ Materi</button>
				</form>
			</div>
		{/each}

		<form method="POST" action="?/createSubPhase" class="inline-add" use:enhance={enhanceHandler()}>
			<input type="hidden" name="phaseId" value={phase.id} />
			<input type="text" name="title" placeholder="Tambah sub-fase..." required class="mini-input" />
			<button type="submit" class="btn-primary-gradient mini-btn">+ Sub-Fase</button>
		</form>
	</section>
{/each}

<button type="button" class="btn-primary-gradient add-phase-btn" onclick={() => openPhaseDrawer('create')}>
	+ Tambah Fase
</button>

<FormDrawer
	bind:open={editOpen}
	title="Edit Track"
	subtitle="Perbarui informasi track pembelajaran"
>
	<form
		method="POST"
		action="?/updateTrack"
		class="form-stack"
		use:enhance={enhanceHandler(() => (editOpen = false))}
	>
		<TextInput name="title" label="Judul Track" required bind:value={editTitle} />
		<TextArea name="description" label="Deskripsi" bind:value={editDesc} />
		<CustomSelect
			name="majorId"
			label="Jurusan (opsional)"
			options={majorOptions}
			bind:value={editMajorId}
			placeholder="Semua jurusan"
		/>
		<button type="submit" class="btn-primary-gradient">Simpan Perubahan</button>
	</form>
</FormDrawer>

<FormDrawer
	bind:open={phaseDrawer.open}
	title={phaseDrawer.mode === 'edit' ? 'Edit Fase' : 'Tambah Fase'}
	size="sm"
>
	<form
		method="POST"
		action={phaseDrawer.mode === 'edit' ? '?/updatePhase' : '?/createPhase'}
		class="form-stack"
		use:enhance={enhanceHandler(() => (phaseDrawer.open = false))}
	>
		{#if phaseDrawer.mode === 'edit'}
			<input type="hidden" name="phaseId" value={phaseDrawer.id} />
		{/if}
		<TextInput name="title" label="Judul Fase" required bind:value={phaseDrawer.title} />
		<TextArea name="description" label="Deskripsi" bind:value={phaseDrawer.description} />
		<button type="submit" class="btn-primary-gradient">Simpan</button>
	</form>
</FormDrawer>

<FormDrawer
	bind:open={subDrawer.open}
	title={subDrawer.mode === 'edit' ? 'Edit Sub-Fase' : 'Tambah Sub-Fase'}
	size="sm"
>
	<form
		method="POST"
		action={subDrawer.mode === 'edit' ? '?/updateSubPhase' : '?/createSubPhase'}
		class="form-stack"
		use:enhance={enhanceHandler(() => (subDrawer.open = false))}
	>
		<input type="hidden" name="phaseId" value={subDrawer.parentId} />
		{#if subDrawer.mode === 'edit'}
			<input type="hidden" name="subPhaseId" value={subDrawer.id} />
		{/if}
		<TextInput name="title" label="Judul Sub-Fase" required bind:value={subDrawer.title} />
		<TextArea name="description" label="Deskripsi" bind:value={subDrawer.description} />
		<button type="submit" class="btn-primary-gradient">Simpan</button>
	</form>
</FormDrawer>

<form
	method="POST"
	action="?/{confirmState.action}"
	bind:this={confirmForm}
	use:enhance={() => async ({ update }) => {
		await update();
	}}
>
	{#each Object.entries(confirmState.payload) as [key, value]}
		<input type="hidden" name={key} {value} />
	{/each}
</form>

<ConfirmModal
	open={confirmState.open}
	title={confirmState.title}
	message={confirmState.message}
	confirmText="Ya, Hapus"
	oncancel={() => (confirmState = { ...confirmState, open: false })}
	onconfirm={submitConfirm}
/>

<style>
	.empty-box {
		background: #ffffff;
		border: 1px dashed #cbd5e1;
		border-radius: 12px;
		padding: 24px;
		text-align: center;
		font-size: 13px;
		color: #64748b;
	}

	.phase-block {
		background: #ffffff;
		border: 1px solid #e2e8f0;
		border-radius: 14px;
		padding: 14px;
		display: flex;
		flex-direction: column;
		gap: 10px;
	}

	.phase-head,
	.sub-head {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 10px;
		flex-wrap: wrap;
	}

	.phase-label {
		font-family: var(--font-mono, monospace);
		font-size: 10px;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: #4338ca;
	}

	.phase-head h2 {
		font-family: var(--font-macro, sans-serif);
		font-size: 15.5px;
		color: #0f172a;
	}

	.phase-head p,
	.sub-head p {
		font-size: 12px;
		color: #64748b;
		margin-top: 2px;
	}

	.row-actions {
		display: flex;
		align-items: center;
		gap: 5px;
		flex-wrap: wrap;
	}

	.row-actions form {
		display: inline-flex;
	}

	.btn-icon {
		border: 1px solid #e2e8f0;
		background: #ffffff;
		border-radius: 6px;
		width: 28px;
		height: 28px;
		font-size: 10px;
		color: #475569;
		cursor: pointer;
	}

	.btn-icon:hover {
		background: #f1f5f9;
	}

	.btn-ghost.danger {
		color: #b91c1c;
		border-color: #fecaca;
	}

	.sub-block {
		border-left: 3px solid #c7d2fe;
		padding-left: 10px;
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.sub-head h3 {
		font-family: var(--font-macro, sans-serif);
		font-size: 13.5px;
		color: #1e293b;
	}

	.material-row {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 8px;
		flex-wrap: wrap;
		background: #f8fafc;
		border: 1px solid #e2e8f0;
		border-radius: 8px;
		padding: 7px 10px;
	}

	.material-title {
		font-size: 12.5px;
		font-weight: 600;
		color: #0f172a;
		text-decoration: none;
	}

	.material-title:hover {
		color: #4338ca;
	}

	.inline-add {
		display: flex;
		gap: 6px;
	}

	.mini-input {
		flex: 1;
		min-width: 0;
		padding: 7px 10px;
		border: 1px solid #cbd5e1;
		border-radius: 8px;
		font-size: 12.5px;
	}

	.mini-btn {
		border: none;
		border-radius: 8px;
		padding: 0 12px;
		font-size: 12px;
		font-weight: 700;
		cursor: pointer;
		white-space: nowrap;
	}

	.add-phase-btn {
		align-self: flex-start;
		border: none;
		border-radius: 9px;
		padding: 9px 14px;
		font-size: 12.5px;
		font-weight: 700;
		cursor: pointer;
	}

	.form-stack {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}

	@media (max-width: 640px) {
		.phase-head,
		.sub-head {
			flex-direction: column;
		}
	}
</style>
