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
			attachments = [...attachments, { name: file.name, url: json.url, size: json.size ?? file.size }];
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
	title={isNew ? 'Materi Baru' : material?.title || 'Edit Materi'}
	subtitle={'Sub-fase: ' + subPhase.title}
	breadcrumbs={[
		{ label: 'Track Belajar', href: basePath },
		{ label: trackTitle, href: `${basePath}/${trackId}` },
		{ label: isNew ? 'Materi Baru' : 'Edit Materi' }
	]}
>
	{#snippet actions()}
		<a href="{basePath}/{trackId}" class="btn-ghost">&larr; Kembali ke Track</a>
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
			if (result.type === 'success') toast.success((result.data as any)?.success ?? 'Materi disimpan');
			else if (result.type === 'failure') toast.error((result.data as any)?.error ?? 'Gagal menyimpan materi');
		};
	}}
>
	<input type="hidden" name="subPhaseId" value={subPhase.id} />
	<input type="hidden" name="content" value={content} />
	<input type="hidden" name="attachmentsJson" value={JSON.stringify(attachments)} />
	<input type="hidden" name="videosJson" value={JSON.stringify(videos)} />

	<div class="field-block">
		<TextInput name="title" label="Judul Materi" required bind:value={title} />
	</div>

	<div class="field-block">
		<span class="block-label">Isi Materi</span>
		<TiptapEditor bind:value={content} placeholder="Tulis isi materi pembelajaran di sini..." />
	</div>

	<div class="field-block card-box">
		<span class="block-label">Lampiran File</span>
		<div class="attach-list">
			{#each attachments as att, i}
				<span class="attach-chip">
					<a href={att.url} target="_blank" rel="noopener">{att.name}</a>
					<button type="button" onclick={() => removeAttachment(i)} aria-label="Hapus lampiran">&times;</button>
				</span>
			{/each}
		</div>
		<label class="btn-ghost upload-label">
			<input type="file" onchange={handleUpload} disabled={uploading} class="sr-only" />
			{uploading ? 'Mengunggah...' : '+ Unggah Lampiran'}
		</label>
	</div>

	<div class="field-block card-box">
		<span class="block-label">Rekomendasi Video</span>
		{#if videos.length > 0}
			<div class="attach-list">
				{#each videos as v}
					<span class="attach-chip">
						<a href={v.url} target="_blank" rel="noopener">▶ {v.title}</a>
						<button type="button" onclick={() => removeVideo(v.id)} aria-label="Hapus video">&times;</button>
					</span>
				{/each}
			</div>
		{/if}
		<div class="video-row">
			<input type="text" class="mini-input" placeholder="Judul video" bind:value={videoTitle} />
			<input type="url" class="mini-input" placeholder="https://youtube.com/watch?v=..." bind:value={videoUrl} />
			<button type="button" class="btn-ghost" onclick={addVideo}>+ Video</button>
		</div>
	</div>

	<div class="form-actions">
		<a href="{basePath}/{trackId}" class="btn-ghost">Batal</a>
		<button type="submit" class="btn-primary-gradient" disabled={saving || uploading}>
			{saving ? 'Menyimpan...' : 'Simpan Materi'}
		</button>
	</div>
</form>

<style>
	.editor-form {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}

	.field-block {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.card-box {
		background: #ffffff;
		border: 1px solid #e2e8f0;
		border-radius: 12px;
		padding: 14px;
	}

	.block-label {
		font-family: var(--font-macro, sans-serif);
		font-size: 11.5px;
		font-weight: 700;
		color: #475569;
		text-transform: uppercase;
		letter-spacing: 0.03em;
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
		background: #eef2ff;
		border-radius: 6px;
		padding: 4px 8px;
		font-size: 12px;
		max-width: 100%;
	}

	.attach-chip a {
		color: #4338ca;
		text-decoration: none;
		word-break: break-word;
		font-weight: 600;
	}

	.attach-chip button {
		border: none;
		background: transparent;
		color: #b91c1c;
		font-size: 15px;
		cursor: pointer;
		line-height: 1;
	}

	.upload-label {
		align-self: flex-start;
		cursor: pointer;
	}

	.video-row {
		display: flex;
		gap: 6px;
		flex-wrap: wrap;
	}

	.mini-input {
		flex: 1;
		min-width: 160px;
		padding: 8px 10px;
		border: 1px solid #cbd5e1;
		border-radius: 8px;
		font-size: 12.5px;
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
</style>
