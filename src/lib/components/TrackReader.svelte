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
										<span class="attach-label">Rekomendasi video</span>
										{#each material.videoRecommendations as video}
											<a href={video.url} target="_blank" rel="noopener" class="video-item">
												{video.title}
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
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 8px;
		padding: 24px;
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
		font-family: var(--font-body);
		font-size: 24px;
		font-weight: 600;
		line-height: 32px;
		letter-spacing: -0.4px;
		color: var(--on-surface);
		margin: 0;
	}

	.track-desc {
		font-family: var(--font-body);
		font-size: 14px;
		line-height: 20px;
		color: var(--on-surface-subtle);
		white-space: pre-line;
		margin: 0;
	}

	.phase-card {
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 8px;
		padding: 20px;
		display: flex;
		flex-direction: column;
		gap: 16px;
	}

	.phase-head {
		display: flex;
		flex-direction: column;
		gap: 2px;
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
	.muted {
		font-family: var(--font-body);
		font-size: 13px;
		line-height: 18px;
		color: var(--muted);
		margin: 0;
	}

	.phase-num {
		font-family: var(--font-body);
		font-size: 11px;
		font-weight: 600;
		line-height: 16px;
		letter-spacing: 0.4px;
		text-transform: uppercase;
		color: var(--muted);
	}

	.sub-card {
		border-left: 2px solid var(--border);
		padding-left: 16px;
		display: flex;
		flex-direction: column;
		gap: 12px;
	}

	.sub-card h3 {
		font-family: var(--font-body);
		font-size: 14px;
		font-weight: 600;
		line-height: 20px;
		color: var(--on-surface);
		margin: 0;
	}

	.material-card {
		background: var(--surface-sidebar);
		border: 1px solid var(--border);
		border-radius: 8px;
		padding: 16px;
		display: flex;
		flex-direction: column;
		gap: 10px;
	}

	.material-card h4 {
		font-family: var(--font-body);
		font-size: 14px;
		font-weight: 600;
		line-height: 20px;
		color: var(--on-surface);
		margin: 0;
	}

	.material-content {
		font-family: var(--font-body);
		font-size: 14px;
		color: var(--on-surface);
		line-height: 1.7;
		overflow-wrap: anywhere;
	}

	.material-content :global(h1),
	.material-content :global(h2),
	.material-content :global(h3) {
		margin: 16px 0 8px;
		font-weight: 600;
		color: var(--on-surface);
	}

	.material-content :global(p) {
		margin: 8px 0;
	}

	.material-content :global(ul),
	.material-content :global(ol) {
		margin: 8px 0 8px 20px;
	}

	.material-content :global(pre) {
		background: var(--surface-sidebar);
		border: 1px solid var(--border);
		color: var(--on-surface);
		padding: 12px 14px;
		border-radius: 8px;
		overflow-x: auto;
		font-family: var(--font-mono);
		font-size: 13px;
		line-height: 20px;
	}

	.material-content :global(code) {
		font-family: var(--font-mono);
		font-size: 12px;
		background: var(--surface-subtle);
		border: 1px solid var(--border);
		border-radius: 4px;
		padding: 1px 5px;
	}

	.material-content :global(pre code) {
		background: transparent;
		border: none;
		padding: 0;
		font-size: inherit;
	}

	.material-content :global(blockquote) {
		border-left: 2px solid var(--border-hover);
		padding-left: 12px;
		color: var(--muted);
		margin: 8px 0;
	}

	.material-content :global(img) {
		max-width: 100%;
		height: auto;
		border-radius: 8px;
	}

	.material-content :global(a) {
		color: var(--on-surface);
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.attach-list,
	.video-list {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		align-items: center;
	}

	.attach-label {
		font-family: var(--font-body);
		font-size: 11px;
		font-weight: 600;
		line-height: 16px;
		text-transform: uppercase;
		letter-spacing: 0.4px;
		color: var(--muted);
		width: 100%;
	}

	.attach-item,
	.video-item {
		display: inline-flex;
		align-items: center;
		font-family: var(--font-body);
		font-size: 12px;
		font-weight: 500;
		line-height: 16px;
		color: var(--on-surface);
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 6px;
		padding: 5px 9px;
		text-decoration: none;
		word-break: break-word;
		transition: border-color var(--motion-state), background-color var(--motion-state);
	}

	.attach-item:hover,
	.video-item:hover {
		background: var(--surface-subtle);
		border-color: var(--border-hover);
	}

	.empty-reader {
		background: var(--surface);
		border: 1px dashed var(--border-hover);
		border-radius: 8px;
		padding: 32px;
		text-align: center;
		font-family: var(--font-body);
		color: var(--muted);
		font-size: 13px;
	}

	@media (max-width: 640px) {
		.reader {
			padding-bottom: calc(100px + env(safe-area-inset-bottom, 0px));
		}

		.reader-head {
			padding: 16px;
		}

		.phase-card {
			padding: 16px;
		}
	}
</style>
