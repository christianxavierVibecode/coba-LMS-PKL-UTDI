<script lang="ts">
	import type { Snippet } from 'svelte';

	export type StatVariant = 'total' | 'approved' | 'pending' | 'revisi' | 'streak' | 'attendance' | 'track' | 'task';

	interface Props {
		label: string;
		value: string | number;
		subtext?: string;
		variant?: StatVariant;
		href?: string;
		tooltip?: string;
		pillText?: string;
		icon?: Snippet;
	}

	let {
		label,
		value,
		subtext,
		variant = 'total',
		href,
		tooltip,
		pillText,
		icon
	}: Props = $props();

	const variantClasses: Record<StatVariant, string> = {
		total: 'icon-total',
		approved: 'icon-approved',
		pending: 'icon-pending',
		revisi: 'icon-revisi',
		streak: 'icon-streak',
		attendance: 'icon-attendance',
		track: 'icon-track',
		task: 'icon-task'
	};
</script>

{#if href}
	<a {href} class="stat-card stat-card--link" title={tooltip}>
		<div class="stat-card-top">
			<div class="stat-icon {variantClasses[variant]}">
				{#if icon}
					{@render icon()}
				{/if}
			</div>
			{#if pillText}
				<span class="stat-pill">{pillText}</span>
			{/if}
		</div>

		<div class="stat-info">
			<div class="stat-value">{value}</div>
			<div class="stat-label">{label}</div>
			{#if subtext}
				<div class="stat-subtext">{subtext}</div>
			{/if}
		</div>
	</a>
{:else}
	<div class="stat-card" title={tooltip}>
		<div class="stat-card-top">
			<div class="stat-icon {variantClasses[variant]}">
				{#if icon}
					{@render icon()}
				{/if}
			</div>
			{#if pillText}
				<span class="stat-pill">{pillText}</span>
			{/if}
		</div>

		<div class="stat-info">
			<div class="stat-value">{value}</div>
			<div class="stat-label">{label}</div>
			{#if subtext}
				<div class="stat-subtext">{subtext}</div>
			{/if}
		</div>
	</div>
{/if}

<style>
	.stat-card {
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 8px;
		padding: 16px;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		gap: 12px;
		box-shadow: none;
		transition: border-color var(--motion-state);
		text-decoration: none;
		box-sizing: border-box;
	}

	.stat-card--link {
		cursor: pointer;
	}

	.stat-card--link:hover {
		border-color: var(--border-hover);
	}

	.stat-card-top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		width: 100%;
	}

	.stat-icon {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		color: var(--on-surface-subtle);
	}

	.icon-total,
	.icon-approved,
	.icon-pending,
	.icon-revisi,
	.icon-streak,
	.icon-attendance,
	.icon-track,
	.icon-task {
		color: var(--on-surface-subtle);
	}

	.stat-pill {
		font-family: var(--font-mono);
		font-size: 11px;
		font-weight: 500;
		line-height: 16px;
		color: var(--on-surface-subtle);
		background: var(--surface-subtle);
		border: 1px solid var(--border);
		padding: 1px 8px;
		border-radius: 9999px;
		font-variant-numeric: tabular-nums;
	}

	.stat-info {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.stat-value {
		font-family: var(--font-mono);
		font-size: 24px;
		font-weight: 500;
		line-height: 32px;
		color: var(--on-surface);
		font-variant-numeric: tabular-nums;
	}

	.stat-label {
		font-family: var(--font-body);
		font-size: 12px;
		font-weight: 500;
		line-height: 16px;
		color: var(--muted);
	}

	.stat-subtext {
		font-family: var(--font-body);
		font-size: 12px;
		line-height: 16px;
		color: var(--muted);
	}
</style>
