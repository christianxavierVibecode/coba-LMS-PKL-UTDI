<script lang="ts">
	import type { Snippet } from 'svelte';

	interface BreadcrumbItem {
		label: string;
		href?: string;
	}

	interface Props {
		title: string;
		subtitle?: string;
		breadcrumbs?: BreadcrumbItem[];
		badges?: Snippet;
		actions?: Snippet;
		subtitleSnippet?: Snippet;
	}

	let { title, subtitle, breadcrumbs = [], badges, actions, subtitleSnippet }: Props = $props();
</script>

<div class="page-header-card">
	<!-- Row 1: Header Top Row (Breadcrumbs on Left, Badges on Right on Desktop) -->
	<div class="header-top-row">
		{#if breadcrumbs.length > 0}
			<nav class="header-breadcrumb" aria-label="Breadcrumb">
				{#each breadcrumbs as item, idx}
					{#if idx > 0}
						<svg
							width="12"
							height="12"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							class="bc-sep"
							aria-hidden="true"
						>
							<polyline points="9 18 15 12 9 6" />
						</svg>
					{/if}
					{#if item.href}
						<a href={item.href} class="bc-link">{item.label}</a>
					{:else}
						<span class="bc-current">{item.label}</span>
					{/if}
				{/each}
			</nav>
		{/if}

		{#if badges}
			<div class="header-badges header-badges--desktop">
				{@render badges()}
			</div>
		{/if}
	</div>

	<!-- Row 2: Main Content (Title on Left, Badges under Title on Mobile, Actions on Right) -->
	<div class="header-main-content">
		<div class="header-title-block">
			<h1 class="page-header-title">{title}</h1>
			{#if subtitle}
				<p class="page-header-sub">{subtitle}</p>
			{:else if subtitleSnippet}
				{@render subtitleSnippet()}
			{/if}
			{#if badges}
				<div class="header-badges header-badges--mobile">
					{@render badges()}
				</div>
			{/if}
		</div>

		{#if actions}
			<div class="header-actions">
				{@render actions()}
			</div>
		{/if}
	</div>
</div>

<style>
	.page-header-card {
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 8px;
		padding: 16px 20px;
		box-shadow: none;
		display: flex;
		flex-direction: column;
		gap: 10px;
		width: 100%;
		box-sizing: border-box;
	}

	@media (max-width: 640px) {
		.page-header-card {
			padding: 12px 14px;
			gap: 8px;
		}
	}

	.header-top-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		flex-wrap: wrap;
	}

	.header-breadcrumb {
		display: flex;
		align-items: center;
		gap: 4px;
	}

	.bc-link,
	.bc-current {
		font-family: var(--font-body);
		font-size: 12px;
		line-height: 16px;
		font-weight: 500;
		text-decoration: none;
		transition: color var(--motion-state);
	}

	.bc-link {
		color: var(--muted);
	}

	.bc-link:hover {
		color: var(--on-surface);
	}

	.bc-current {
		color: var(--on-surface-subtle);
	}

	.bc-sep {
		color: var(--muted);
		flex-shrink: 0;
	}

	.header-badges {
		display: flex;
		align-items: center;
		gap: 6px;
		flex-wrap: wrap;
	}

	.header-badges--desktop {
		display: flex;
	}

	.header-badges--mobile {
		display: none;
	}

	@media (max-width: 640px) {
		.header-badges--desktop {
			display: none;
		}

		.header-badges--mobile {
			display: flex;
			align-items: center;
			gap: 6px;
			flex-wrap: wrap;
			margin-top: 4px;
		}
	}

	.header-main-content {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 16px;
		flex-wrap: wrap;
	}

	.header-title-block {
		display: flex;
		flex-direction: column;
		gap: 4px;
		flex: 1;
		min-width: 0;
	}

	@media (max-width: 640px) {
		.header-title-block {
			gap: 3px;
		}
	}

	.page-header-title {
		font-family: var(--font-body);
		font-size: 24px;
		font-weight: 600;
		line-height: 32px;
		letter-spacing: -0.4px;
		color: var(--on-surface);
		margin: 0;
	}

	.page-header-sub {
		font-family: var(--font-body);
		font-size: 13px;
		line-height: 18px;
		color: var(--muted);
		margin: 0;
	}

	@media (max-width: 640px) {
		.page-header-title {
			font-size: 20px;
			line-height: 28px;
		}
	}

	.header-actions {
		display: flex;
		align-items: center;
		gap: 8px;
		flex-wrap: wrap;
	}
</style>
