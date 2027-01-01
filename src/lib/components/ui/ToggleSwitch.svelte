<script lang="ts">
	let {
		name = '',
		label = '',
		description = '',
		checked = $bindable(false),
		disabled = false,
		onLabel = 'Aktif',
		offLabel = 'Nonaktif',
		id = ''
	}: {
		name?: string;
		label?: string;
		description?: string;
		checked?: boolean;
		disabled?: boolean;
		onLabel?: string;
		offLabel?: string;
		id?: string;
	} = $props();
</script>

<div class="toggle-field">
	<!-- Hidden input for standard HTML form submission -->
	{#if name}
		<input type="hidden" {name} value={checked ? 'true' : 'false'} />
	{/if}

	<div class="toggle-row">
		<button
			type="button"
			id={id || name}
			class="toggle-track"
			class:toggle-track--checked={checked}
			{disabled}
			onclick={() => (checked = !checked)}
			role="switch"
			aria-checked={checked}
		>
			<span class="toggle-thumb" class:toggle-thumb--checked={checked}></span>
		</button>

		<div class="toggle-info">
			{#if label}
				<span class="toggle-label">{label}</span>
			{/if}
			<span class="toggle-status" class:toggle-status--on={checked}>
				{checked ? onLabel : offLabel}
			</span>
			{#if description}
				<p class="toggle-desc">{description}</p>
			{/if}
		</div>
	</div>
</div>

<style>
	.toggle-field {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}

	.toggle-row {
		display: flex;
		align-items: flex-start;
		gap: 12px;
	}

	.toggle-track {
		width: 36px;
		height: 20px;
		border-radius: 9999px;
		background: var(--border-hover);
		border: none;
		cursor: pointer;
		position: relative;
		padding: 2px;
		transition: background-color var(--motion-state);
		flex-shrink: 0;
		outline: none;
		margin-top: 1px;
	}

	.toggle-track:hover:not(:disabled) {
		background: #a1a1aa;
	}

	.toggle-track--checked {
		background: var(--primary) !important;
	}

	.toggle-track:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.toggle-thumb {
		width: 16px;
		height: 16px;
		border-radius: 50%;
		background: #ffffff;
		display: block;
		transition: transform var(--motion-state);
		transform: translateX(0);
	}

	.toggle-thumb--checked {
		transform: translateX(16px);
	}

	.toggle-info {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.toggle-label {
		font-family: var(--font-body);
		font-size: 13px;
		font-weight: 500;
		line-height: 18px;
		color: var(--on-surface);
	}

	.toggle-status {
		font-family: var(--font-body);
		font-size: 12px;
		font-weight: 500;
		line-height: 16px;
		color: var(--muted);
	}

	.toggle-status--on {
		color: var(--emerald-text);
	}

	.toggle-desc {
		font-family: var(--font-body);
		font-size: 12px;
		line-height: 16px;
		color: var(--muted);
		margin: 0;
	}
</style>
