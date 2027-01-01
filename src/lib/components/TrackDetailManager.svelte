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
	let materialDrawer = $state({
		open: false,
		subPhaseId: '',
		title: ''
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

	function openMaterialDrawer(subPhaseId: string) {
		materialDrawer = { open: true, subPhaseId, title: '' };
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
		<button type="button" class="btn-primary" onclick={openEditTrack}>Edit track</button>
		<form method="POST" action="?/togglePublish" use:enhance={enhanceHandler()}>
			<input type="hidden" name="publish" value={track.isPublished ? 'false' : 'true'} />
			<button type="submit" class="btn-ghost">
				{track.isPublished ? 'Jadikan draft' : 'Publikasikan'}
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
			Hapus track
		</button>
	{/snippet}
</PageHeaderCard>

{#if phases.length === 0}
	<div class="empty-box">Belum ada fase. Mulai dengan menambahkan fase pembelajaran pertama.</div>
{/if}

{#each phases as phase, pIdx (phase.id)}
	<section class="phase-block">
		<header class="phase-head">
			<div class="phase-title">
				<span class="phase-label">Fase {pIdx + 1}</span>
				<h2>{phase.title}</h2>
				{#if phase.description}<p>{phase.description}</p>{/if}
			</div>
			<div class="row-actions">
				{#if swappedIds(phases, pIdx, -1)}
					<form method="POST" action="?/reorderPhases" use:enhance={enhanceHandler()}>
						<input type="hidden" name="ids" value={swappedIds(phases, pIdx, -1)} />
						<button class="btn-icon" title="Naikkan fase" aria-label="Naikkan fase">
							<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="18 15 12 9 6 15" /></svg>
						</button>
					</form>
				{/if}
				{#if swappedIds(phases, pIdx, 1)}
					<form method="POST" action="?/reorderPhases" use:enhance={enhanceHandler()}>
						<input type="hidden" name="ids" value={swappedIds(phases, pIdx, 1)} />
						<button class="btn-icon" title="Turunkan fase" aria-label="Turunkan fase">
							<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="6 9 12 15 18 9" /></svg>
						</button>
					</form>
				{/if}
				<button class="btn-ghost btn-sm" type="button" onclick={() => openPhaseDrawer('edit', phase)}>Edit</button>
				<button class="btn-ghost btn-sm" type="button" onclick={() => openSubDrawer('create', phase.id)}>
					Tambah sub-fase
				</button>
				<button
					class="btn-ghost btn-sm danger"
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
					<div class="sub-title">
						<h3>{sub.title}</h3>
						{#if sub.description}<p>{sub.description}</p>{/if}
					</div>
					<div class="row-actions">
						{#if swappedIds(phase.subPhases, sIdx, -1)}
							<form method="POST" action="?/reorderSubPhases" use:enhance={enhanceHandler()}>
								<input type="hidden" name="ids" value={swappedIds(phase.subPhases, sIdx, -1)} />
								<input type="hidden" name="phaseId" value={phase.id} />
								<button class="btn-icon" title="Naikkan sub-fase" aria-label="Naikkan sub-fase">
									<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="18 15 12 9 6 15" /></svg>
								</button>
							</form>
						{/if}
						{#if swappedIds(phase.subPhases, sIdx, 1)}
							<form method="POST" action="?/reorderSubPhases" use:enhance={enhanceHandler()}>
								<input type="hidden" name="ids" value={swappedIds(phase.subPhases, sIdx, 1)} />
								<input type="hidden" name="phaseId" value={phase.id} />
								<button class="btn-icon" title="Turunkan sub-fase" aria-label="Turunkan sub-fase">
									<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="6 9 12 15 18 9" /></svg>
								</button>
							</form>
						{/if}
						<button class="btn-ghost btn-sm" type="button" onclick={() => openSubDrawer('edit', phase.id, sub)}>Edit</button>
						<button class="btn-ghost btn-sm" type="button" onclick={() => openMaterialDrawer(sub.id)}>
							Tambah materi
						</button>
						<button
							class="btn-ghost btn-sm danger"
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
									<button class="btn-icon" title="Naikkan materi" aria-label="Naikkan materi">
										<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="18 15 12 9 6 15" /></svg>
									</button>
								</form>
							{/if}
							{#if swappedIds(sub.materials, mIdx, 1)}
								<form method="POST" action="?/reorderMaterials" use:enhance={enhanceHandler()}>
									<input type="hidden" name="ids" value={swappedIds(sub.materials, mIdx, 1)} />
									<input type="hidden" name="subPhaseId" value={sub.id} />
									<button class="btn-icon" title="Turunkan materi" aria-label="Turunkan materi">
										<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="6 9 12 15 18 9" /></svg>
									</button>
								</form>
							{/if}
							<a class="btn-ghost btn-sm" href="{basePath}/{track.id}/materials/{material.id}">Buka</a>
							<button
								class="btn-ghost btn-sm danger"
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

				{#if sub.materials.length === 0}
					<p class="sub-empty">Belum ada materi pada sub-fase ini.</p>
				{/if}
			</div>
		{/each}
	</section>
{/each}

<button type="button" class="btn-primary add-phase-btn" onclick={() => openPhaseDrawer('create')}>
	Tambah fase
</button>

<FormDrawer
	bind:open={editOpen}
	title="Edit track"
	subtitle="Perbarui informasi track pembelajaran"
>
	<form
		id="edit-track-form"
		method="POST"
		action="?/updateTrack"
		class="form-stack"
		use:enhance={enhanceHandler(() => (editOpen = false))}
	>
		<TextInput name="title" label="Judul track" required bind:value={editTitle} />
		<TextArea name="description" label="Deskripsi" bind:value={editDesc} />
		<CustomSelect
			name="majorId"
			label="Jurusan (opsional)"
			options={majorOptions}
			bind:value={editMajorId}
			placeholder="Semua jurusan"
		/>
	</form>
	{#snippet footer()}
		<button type="button" class="btn-ghost" onclick={() => (editOpen = false)}>Batal</button>
		<button type="submit" form="edit-track-form" class="btn-primary">Simpan perubahan</button>
	{/snippet}
</FormDrawer>

<FormDrawer
	bind:open={phaseDrawer.open}
	title={phaseDrawer.mode === 'edit' ? 'Edit fase' : 'Tambah fase'}
	size="sm"
>
	<form
		id="phase-form"
		method="POST"
		action={phaseDrawer.mode === 'edit' ? '?/updatePhase' : '?/createPhase'}
		class="form-stack"
		use:enhance={enhanceHandler(() => (phaseDrawer.open = false))}
	>
		{#if phaseDrawer.mode === 'edit'}
			<input type="hidden" name="phaseId" value={phaseDrawer.id} />
		{/if}
		<TextInput name="title" label="Judul fase" required bind:value={phaseDrawer.title} />
		<TextArea name="description" label="Deskripsi" bind:value={phaseDrawer.description} />
	</form>
	{#snippet footer()}
		<button type="button" class="btn-ghost" onclick={() => (phaseDrawer.open = false)}>Batal</button>
		<button type="submit" form="phase-form" class="btn-primary">Simpan</button>
	{/snippet}
</FormDrawer>

<FormDrawer
	bind:open={subDrawer.open}
	title={subDrawer.mode === 'edit' ? 'Edit sub-fase' : 'Tambah sub-fase'}
	size="sm"
>
	<form
		id="sub-form"
		method="POST"
		action={subDrawer.mode === 'edit' ? '?/updateSubPhase' : '?/createSubPhase'}
		class="form-stack"
		use:enhance={enhanceHandler(() => (subDrawer.open = false))}
	>
		<input type="hidden" name="phaseId" value={subDrawer.parentId} />
		{#if subDrawer.mode === 'edit'}
			<input type="hidden" name="subPhaseId" value={subDrawer.id} />
		{/if}
		<TextInput name="title" label="Judul sub-fase" required bind:value={subDrawer.title} />
		<TextArea name="description" label="Deskripsi" bind:value={subDrawer.description} />
	</form>
	{#snippet footer()}
		<button type="button" class="btn-ghost" onclick={() => (subDrawer.open = false)}>Batal</button>
		<button type="submit" form="sub-form" class="btn-primary">Simpan</button>
	{/snippet}
</FormDrawer>

<FormDrawer
	bind:open={materialDrawer.open}
	title="Tambah materi"
	subtitle="Materi baru akan ditambahkan ke sub-fase terpilih"
	size="sm"
>
	<form
		id="material-create-form"
		method="POST"
		action="?/createMaterial"
		class="form-stack"
		use:enhance={enhanceHandler(() => (materialDrawer.open = false))}
	>
		<input type="hidden" name="subPhaseId" value={materialDrawer.subPhaseId} />
		<TextInput name="title" label="Judul materi" required bind:value={materialDrawer.title} />
	</form>
	{#snippet footer()}
		<button type="button" class="btn-ghost" onclick={() => (materialDrawer.open = false)}>Batal</button>
		<button type="submit" form="material-create-form" class="btn-primary">Tambah materi</button>
	{/snippet}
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
	confirmText="Hapus"
	oncancel={() => (confirmState = { ...confirmState, open: false })}
	onconfirm={submitConfirm}
/>

<style>
	.empty-box {
		background: var(--surface);
		border: 1px dashed var(--border-hover);
		border-radius: 8px;
		padding: 32px 24px;
		text-align: center;
		font-family: var(--font-body);
		font-size: 13px;
		line-height: 18px;
		color: var(--muted);
	}

	.phase-block {
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 8px;
		padding: 16px;
		display: flex;
		flex-direction: column;
		gap: 16px;
	}

	.phase-head,
	.sub-head {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 12px;
		flex-wrap: wrap;
	}

	.phase-title,
	.sub-title {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}

	.phase-label {
		font-family: var(--font-body);
		font-size: 11px;
		font-weight: 600;
		letter-spacing: 0.4px;
		text-transform: uppercase;
		color: var(--muted);
	}

	.phase-head h2 {
		font-family: var(--font-body);
		font-size: 16px;
		font-weight: 600;
		line-height: 24px;
		letter-spacing: -0.2px;
		color: var(--on-surface);
		margin: 0;
	}

	.phase-head p,
	.sub-head p {
		font-family: var(--font-body);
		font-size: 13px;
		line-height: 18px;
		color: var(--muted);
		margin: 0;
	}

	.row-actions {
		display: flex;
		align-items: center;
		gap: 6px;
		flex-wrap: wrap;
	}

	.row-actions form {
		display: inline-flex;
	}

	.btn-icon {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		border: 1px solid var(--border);
		background: var(--surface);
		border-radius: 6px;
		width: 28px;
		height: 28px;
		color: var(--on-surface-subtle);
		cursor: pointer;
		transition: background-color var(--motion-state), border-color var(--motion-state), color var(--motion-state);
	}

	.btn-icon:hover {
		background: var(--surface-sidebar);
		border-color: var(--border-hover);
		color: var(--on-surface);
	}

	.btn-sm {
		height: 28px;
		padding: 0 8px;
		font-size: 12px;
	}

	.btn-ghost.danger {
		color: var(--rose-text);
		border-color: var(--rose-border);
	}

	.sub-block {
		border-left: 2px solid var(--border);
		padding-left: 14px;
		display: flex;
		flex-direction: column;
		gap: 10px;
	}

	.sub-head h3 {
		font-family: var(--font-body);
		font-size: 14px;
		font-weight: 600;
		line-height: 20px;
		color: var(--on-surface);
		margin: 0;
	}

	.material-row {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 8px;
		flex-wrap: wrap;
		background: var(--surface-sidebar);
		border: 1px solid var(--border);
		border-radius: 6px;
		padding: 8px 10px;
	}

	.material-title {
		font-family: var(--font-body);
		font-size: 13px;
		font-weight: 500;
		line-height: 18px;
		color: var(--on-surface);
		text-decoration: none;
	}

	.material-title:hover {
		text-decoration: underline;
		text-underline-offset: 2px;
	}

	.sub-empty {
		font-family: var(--font-body);
		font-size: 12px;
		line-height: 16px;
		color: var(--muted);
		margin: 0;
	}

	.add-phase-btn {
		align-self: flex-start;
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
