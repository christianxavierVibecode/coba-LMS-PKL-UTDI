<script lang="ts">
	import { sanitizeRichHtml } from '$lib/utils/sanitizer';

	let { trackData }: { trackData: any } = $props();
	let track = $derived(trackData.track);
	let phases = $derived(trackData.phases ?? []);
</script>

<article class="reader">
	<header class="reader-head">
		<div class="chips">
			<span class="badge badge-primary">{trackData.schoolName ?? 'Sekolah'}</span>
			<span class="badge badge-neutral">{trackData.majorName ?? 'Semua Jurusan'}</span>
		</div>
		<h1>{track.title}</h1>
		{#if track.description}
			<p class="track-desc">{track.description}</p>
		{/if}
	</header>

	{#if phases.length === 0}
		<div class="empty-reader">Track ini belum memiliki fase pembelajaran.</div>
	{:else}
		{#each phases as phase, pIdx (phase.id)}
			<section class="phase-card">
				<div class="phase-head">
					<span class="phase-num">Fase {pIdx + 1}</span>
					<h2>{phase.title}</h2>
					{#if phase.description}<p>{phase.description}</p>{/if}
				</div>

				{#if phase.subPhases.length === 0}
					<p class="muted">Belum ada sub-fase.</p>
				{/if}

				{#each phase.subPhases as sub (sub.id)}
					<div class="sub-card">
						<h3>{sub.title}</h3>
						{#if sub.description}<p class="muted">{sub.description}</p>{/if}

						{#each sub.materials as material (material.id)}
							<div class="material-card">
								<h4>{material.title}</h4>
								{#if material.content}
									<div class="material-content">{@html sanitizeRichHtml(material.content)}</div>
								{/if}

								{#if Array.isArray(material.attachments) && material.attachments.length > 0}
									<div class="attach-list">
										<span class="attach-label">Lampiran</span>
										{#each material.attachments as att}
											<a href={att.url} target="_blank" rel="noopener" class="attach-item">
												{att.name}
											</a>
										{/each}
									</div>
								{/if}

								{#if Array.isArray(material.videoRecommendations) && material.videoRecommendations.length > 0}
									<div class="video-list">
										<span class="attach-label">Rekomendasi Video</span>
										{#each material.videoRecommendations as video}
											<a href={video.url} target="_blank" rel="noopener" class="video-item">
												▶ {video.title}
											</a>
										{/each}
									</div>
								{/if}
							</div>
						{/each}
					</div>
				{/each}
			</section>
		{/each}
	{/if}
</article>

<style>
	.reader {
		display: flex;
		flex-direction: column;
		gap: 16px;
		padding-bottom: calc(40px + env(safe-area-inset-bottom, 0px));
	}

	.reader-head {
		background: #ffffff;
		border: 1px solid #e2e8f0;
		border-radius: 14px;
		padding: 20px;
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.chips {
		display: flex;
		gap: 6px;
		flex-wrap: wrap;
	}

	h1 {
		font-family: var(--font-macro, sans-serif);
		font-size: 24px;
		color: #0f172a;
		line-height: 1.25;
	}

	.track-desc {
		font-size: 13.5px;
		color: #475569;
		line-height: 1.6;
		white-space: pre-line;
	}

	.phase-card {
		background: #ffffff;
		border: 1px solid #e2e8f0;
		border-radius: 14px;
		padding: 16px;
		display: flex;
		flex-direction: column;
		gap: 12px;
	}

	.phase-head h2 {
		font-family: var(--font-macro, sans-serif);
		font-size: 17px;
		color: #0f172a;
		margin-top: 4px;
	}

	.phase-head p,
	.muted {
		font-size: 12.5px;
		color: #64748b;
		margin-top: 2px;
	}

	.phase-num {
		font-family: var(--font-mono, monospace);
		font-size: 10.5px;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: #4338ca;
	}

	.sub-card {
		border-left: 3px solid #c7d2fe;
		padding-left: 12px;
		display: flex;
		flex-direction: column;
		gap: 10px;
	}

	.sub-card h3 {
		font-family: var(--font-macro, sans-serif);
		font-size: 14.5px;
		color: #1e293b;
	}

	.material-card {
		background: #f8fafc;
		border: 1px solid #e2e8f0;
		border-radius: 10px;
		padding: 12px 14px;
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.material-card h4 {
		font-family: var(--font-macro, sans-serif);
		font-size: 13.5px;
		color: #0f172a;
	}

	.material-content {
		font-size: 13.5px;
		color: #334155;
		line-height: 1.7;
		overflow-wrap: anywhere;
	}

	.material-content :global(h1),
	.material-content :global(h2),
	.material-content :global(h3) {
		margin: 12px 0 6px;
		font-weight: 700;
	}

	.material-content :global(p) {
		margin: 6px 0;
	}

	.material-content :global(ul),
	.material-content :global(ol) {
		margin: 6px 0 6px 20px;
	}

	.material-content :global(pre) {
		background: #0f172a;
		color: #e2e8f0;
		padding: 10px 12px;
		border-radius: 8px;
		overflow-x: auto;
		font-family: var(--font-mono, monospace);
		font-size: 12px;
	}

	.material-content :global(code) {
		font-family: var(--font-mono, monospace);
		font-size: 12px;
	}

	.material-content :global(blockquote) {
		border-left: 3px solid #cbd5e1;
		padding-left: 10px;
		color: #64748b;
		margin: 8px 0;
	}

	.material-content :global(img) {
		max-width: 100%;
		height: auto;
		border-radius: 8px;
	}

	.material-content :global(a) {
		color: #4338ca;
		text-decoration: underline;
	}

	.attach-list,
	.video-list {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		align-items: center;
	}

	.attach-label {
		font-size: 10.5px;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: #64748b;
		width: 100%;
	}

	.attach-item,
	.video-item {
		font-size: 12px;
		font-weight: 600;
		color: #4338ca;
		background: #eef2ff;
		border-radius: 6px;
		padding: 4px 9px;
		text-decoration: none;
		word-break: break-word;
	}

	.empty-reader {
		background: #ffffff;
		border: 1px dashed #cbd5e1;
		border-radius: 12px;
		padding: 28px;
		text-align: center;
		color: #64748b;
		font-size: 13px;
	}
</style>
