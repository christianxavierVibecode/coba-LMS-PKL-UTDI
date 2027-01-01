<script lang="ts">
	import type { Snippet } from 'svelte';

	export type EmptyIconTheme = 'green' | 'indigo' | 'amber' | 'slate';

	interface Props {
		title: string;
		description?: string;
		iconTheme?: EmptyIconTheme;
		actionText?: string;
		actionHref?: string;
		onAction?: () => void;
		icon?: Snippet;
	}

	let {
		title,
		description,
		iconTheme = 'slate',
		actionText,
		actionHref,
		onAction,
		icon
	}: Props = $props();

	const themeClasses: Record<EmptyIconTheme, string> = {
		green: 'icon-wrap--green',
		indigo: 'icon-wrap--indigo',
		amber: 'icon-wrap--amber',
		slate: 'icon-wrap--slate'
	};
</script>

<div class="empty-state">
	<div class="empty-icon-wrap {themeClasses[iconTheme]}">
		{#if icon}
			{@render icon()}
		{:else}
			<svg
				width="20"
				height="20"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="1.75"
			>
				<circle cx="12" cy="12" r="10" />
				<line x1="12" y1="8" x2="12" y2="12" />
				<line x1="12" y1="16" x2="12.01" y2="16" />
			</svg>
		{/if}
	</div>

	<h3 class="empty-title">{title}</h3>
	{#if description}
		<p class="empty-sub">{description}</p>
	{/if}

	{#if actionText}
		<div class="empty-action-row">
			{#if actionHref}
				<a href={actionHref} class="btn-primary empty-btn">
					{actionText}
				</a>
			{:else if onAction}
				<button type="button" onclick={onAction} class="btn-primary empty-btn">
					{actionText}
				</button>
			{/if}
		</div>
	{/if}
</div>

<style>
	.empty-state {
		text-align: center;
		padding: 48px 24px;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		width: 100%;
		box-sizing: border-box;
	}

	.empty-icon-wrap {
		width: 40px;
		height: 40px;
		border-radius: 8px;
		display: flex;
		align-items: center;
		justify-content: center;
		margin-bottom: 12px;
		flex-shrink: 0;
		background: var(--surface-subtle);
		color: var(--on-surface-subtle);
	}

	.icon-wrap--green {
		background: var(--emerald-bg);
		color: var(--emerald-text);
	}
	.icon-wrap--indigo {
		background: var(--surface-subtle);
		color: var(--on-surface);
	}
	.icon-wrap--amber {
		background: var(--amber-bg);
		color: var(--amber-text);
	}
	.icon-wrap--slate {
		background: var(--surface-subtle);
		color: var(--on-surface-subtle);
	}

	.empty-title {
		font-family: var(--font-body);
		font-size: 14px;
		font-weight: 600;
		line-height: 20px;
		color: var(--on-surface);
		margin: 0 0 4px;
	}

	.empty-sub {
		font-family: var(--font-body);
		font-size: 13px;
		line-height: 18px;
		color: var(--muted);
		max-width: 340px;
		margin: 0;
	}

	.empty-action-row {
		margin-top: 16px;
	}

	.empty-btn {
		height: 32px;
		padding: 0 12px;
		font-size: 12px;
	}
</style>
