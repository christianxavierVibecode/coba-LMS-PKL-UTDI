<script lang="ts">
	import { enhance } from '$app/forms';
	import { toast } from '$lib/stores/toast';
	import PageHeaderCard from '$lib/components/ui/PageHeaderCard.svelte';
	import TextInput from '$lib/components/ui/TextInput.svelte';
	import TiptapEditor from '$lib/components/TiptapEditor.svelte';

	let {
		basePath,
		trackId,
		trackTitle,
		subPhase,
		material,
		isNew
	}: {
		basePath: string;
		trackId: string;
		trackTitle: string;
		subPhase: { id: string; title: string };
		material: any;
		isNew: boolean;
	} = $props();

	let title = $state(material?.title ?? '');
	let content = $state(material?.content ?? '');
	let attachments = $state<Array<{ name: string; url: string; size: number }>>(
		Array.isArray(material?.attachments) ? [...material.attachments] : []
	);
	let videos = $state<Array<any>>(
		Array.isArray(material?.videoRecommendations) ? [...material.videoRecommendations] : []
	);
	let uploading = $state(false);
	let saving = $state(false);
	let videoTitle = $state('');
	let videoUrl = $state('');

	async function handleUpload(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		uploading = true;
		try {
			const fd = new FormData();
			fd.append('file', file);
			fd.append('folder', 'materials');
			const res = await fetch('/api/storage/upload', { method: 'POST', body: fd });
			const json = await res.json();
			if (!res.ok) throw new Error(json.error || 'Gagal mengunggah lampiran');
			attachments = [
				...attachments,
				{ name: file.name, url: json.url, size: json.size ?? file.size }
			];
			toast.success('Lampiran diunggah');
		} catch (err: any) {
			toast.error(err?.message || 'Gagal mengunggah lampiran');
		} finally {
			uploading = false;
			input.value = '';
		}
	}

	async function removeAttachment(index: number) {
		const att = attachments[index];
		attachments = attachments.filter((_, i) => i !== index);
		if (att?.url) {
			fetch('/api/storage/delete', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ url: att.url })
			}).catch(() => {});
		}
	}

	function addVideo() {
		const url = videoUrl.trim();
		const titleVal = videoTitle.trim();
		if (!titleVal || !url) {
			toast.warning('Judul dan URL video wajib diisi');
			return;
		}
		if (!/^https?:\/\//i.test(url)) {
			toast.error('URL video harus diawali http:// atau https://');
			return;
		}
		const match = url.match(/(?:v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{6,})/);
		const youtubeId = match?.[1] ?? url;
		videos = [
			...videos,
			{
				id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
				title: titleVal,
				url,
				youtubeId,
				note: ''
			}
		];
		videoTitle = '';
		videoUrl = '';
	}

	function removeVideo(id: string) {
		videos = videos.filter((v) => v.id !== id);
	}
</script>

<PageHeaderCard
	title={isNew ? 'Materi baru' : material?.title || 'Edit materi'}
	subtitle={'Sub-fase: ' + subPhase.title}
	breadcrumbs={[
		{ label: 'Track Belajar', href: basePath },
		{ label: trackTitle, href: `${basePath}/${trackId}` },
		{ label: isNew ? 'Materi baru' : 'Edit materi' }
	]}
>
	{#snippet actions()}
		<a href="{basePath}/{trackId}" class="btn-ghost">
			<svg
				width="14"
				height="14"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				aria-hidden="true"
				><line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" /></svg
			>
			Kembali ke track
		</a>
	{/snippet}
</PageHeaderCard>

<form
	method="POST"
	action="?/save"
	class="editor-form"
	use:enhance={() => {
		saving = true;
		return async ({ result, update }) => {
			await update();
			saving = false;
			if (result.type === 'success')
				toast.success((result.data as any)?.success ?? 'Materi disimpan');
			else if (result.type === 'failure')
				toast.error((result.data as any)?.error ?? 'Gagal menyimpan materi');
		};
	}}
>
	<input type="hidden" name="subPhaseId" value={subPhase.id} />
	<input type="hidden" name="content" value={content} />
	<input type="hidden" name="attachmentsJson" value={JSON.stringify(attachments)} />
	<input type="hidden" name="videosJson" value={JSON.stringify(videos)} />

	<div class="field-block">
		<TextInput name="title" label="Judul materi" required bind:value={title} />
	</div>

	<div class="field-block">
		<span class="block-label">Isi materi</span>
		<TiptapEditor bind:value={content} placeholder="Tulis isi materi pembelajaran di sini..." />
	</div>

	<div class="field-block card-box">
		<span class="block-label">Lampiran file</span>
		{#if attachments.length > 0}
			<div class="attach-list">
				{#each attachments as att, i}
					<span class="attach-chip">
						<a href={att.url} target="_blank" rel="noopener">{att.name}</a>
						<button type="button" onclick={() => removeAttachment(i)} aria-label="Hapus lampiran"
							>&times;</button
						>
					</span>
				{/each}
			</div>
		{/if}
		<label class="btn-ghost upload-label">
			<input type="file" onchange={handleUpload} disabled={uploading} class="sr-only" />
			<svg
				width="14"
				height="14"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				aria-hidden="true"
				><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline
					points="17 8 12 3 7 8"
				/><line x1="12" y1="3" x2="12" y2="15" /></svg
			>
			{uploading ? 'Mengunggah...' : 'Unggah lampiran'}
		</label>
	</div>

	<div class="field-block card-box">
		<span class="block-label">Rekomendasi video</span>
		{#if videos.length > 0}
			<div class="attach-list">
				{#each videos as v}
					<span class="attach-chip">
						<a href={v.url} target="_blank" rel="noopener">{v.title}</a>
						<button type="button" onclick={() => removeVideo(v.id)} aria-label="Hapus video"
							>&times;</button
						>
					</span>
				{/each}
			</div>
		{/if}
		<div class="video-row">
			<input type="text" class="mini-input" placeholder="Judul video" bind:value={videoTitle} />
			<input
				type="url"
				class="mini-input"
				placeholder="https://youtube.com/watch?v=..."
				bind:value={videoUrl}
			/>
			<button type="button" class="btn-ghost" onclick={addVideo}>Tambah video</button>
		</div>
	</div>

	<div class="form-actions">
		<a href="{basePath}/{trackId}" class="btn-ghost">Batal</a>
		<button type="submit" class="btn-primary" disabled={saving || uploading}>
			{saving ? 'Menyimpan...' : 'Simpan materi'}
		</button>
	</div>
</form>

<style>
	.editor-form {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}

	.field-block {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.card-box {
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 8px;
		padding: 16px;
	}

	.block-label {
		font-family: var(--font-body);
		font-size: 13px;
		font-weight: 500;
		line-height: 18px;
		color: var(--on-surface);
	}

	.attach-list {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}

	.attach-chip {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		background: var(--surface-subtle);
		border: 1px solid var(--border);
		border-radius: 6px;
		padding: 4px 8px;
		font-family: var(--font-body);
		font-size: 12px;
		line-height: 16px;
		max-width: 100%;
	}

	.attach-chip a {
		color: var(--on-surface);
		text-decoration: none;
		word-break: break-word;
		font-weight: 500;
	}

	.attach-chip a:hover {
		text-decoration: underline;
		text-underline-offset: 2px;
	}

	.attach-chip button {
		border: none;
		background: transparent;
		color: var(--muted);
		font-size: 15px;
		cursor: pointer;
		line-height: 1;
		padding: 0 2px;
	}

	.attach-chip button:hover {
		color: var(--rose-text);
	}

	.upload-label {
		align-self: flex-start;
		cursor: pointer;
	}

	.video-row {
		display: flex;
		gap: 8px;
		flex-wrap: wrap;
	}

	.mini-input {
		flex: 1;
		min-width: 160px;
		height: 36px;
		padding: 0 10px;
		border: 1px solid var(--border);
		border-radius: 6px;
		font-family: var(--font-body);
		font-size: 13px;
		color: var(--on-surface);
		background: var(--surface);
		outline: none;
		transition:
			border-color var(--motion-state),
			box-shadow var(--motion-state);
	}

	.mini-input:focus {
		border-color: var(--primary);
		box-shadow: 0 0 0 3px rgba(24, 24, 27, 0.08);
	}

	.form-actions {
		display: flex;
		justify-content: flex-end;
		gap: 8px;
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
	}

	@media (max-width: 640px) {
		.form-actions {
			flex-direction: column-reverse;
		}
		.form-actions :global(.btn-primary),
		.form-actions :global(.btn-ghost) {
			width: 100%;
		}
	}
</style>
