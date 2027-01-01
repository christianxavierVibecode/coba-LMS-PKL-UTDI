<script lang="ts">
	let {
		name = '',
		label = '',
		required = false,
		value = $bindable(''),
		placeholder = '',
		rows = 4,
		maxlength = 0,
		disabled = false,
		error = '',
		hint = '',
		id = ''
	}: {
		name?: string;
		label?: string;
		required?: boolean;
		value?: string;
		placeholder?: string;
		rows?: number;
		maxlength?: number;
		disabled?: boolean;
		error?: string;
		hint?: string;
		id?: string;
	} = $props();

	let charCount = $derived(value ? value.length : 0);
</script>

<div class="textarea-field">
	<div class="label-row">
		{#if label}
			<label for={id || name} class="field-label">
				{label}
				{#if required}<span class="req-star" aria-hidden="true">*</span>{/if}
			</label>
		{/if}

		{#if maxlength > 0}
			<span class="char-count" class:char-count--max={charCount >= maxlength}>
				{charCount}/{maxlength}
			</span>
		{/if}
	</div>

	<textarea
		{name}
		id={id || name}
		bind:value
		{rows}
		{placeholder}
		{disabled}
		{required}
		maxlength={maxlength > 0 ? maxlength : undefined}
		class="custom-textarea"
		class:custom-textarea--error={!!error}></textarea>

	{#if error}
		<p class="field-error">{error}</p>
	{:else if hint}
		<p class="field-hint">{hint}</p>
	{/if}
</div>

<style>
	.textarea-field {
		display: flex;
		flex-direction: column;
		gap: 6px;
		width: 100%;
	}

	.label-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
	}

	.field-label {
		font-family: var(--font-body);
		font-size: 13px;
		font-weight: 500;
		line-height: 18px;
		color: var(--on-surface);
		display: flex;
		align-items: center;
		gap: 3px;
		margin: 0;
	}

	.req-star {
		color: var(--rose-text);
	}

	.char-count {
		font-family: var(--font-mono);
		font-size: 12px;
		line-height: 16px;
		font-weight: 400;
		color: var(--muted);
		font-variant-numeric: tabular-nums;
	}

	.char-count--max {
		color: var(--rose-text);
	}

	.custom-textarea {
		width: 100%;
		padding: 8px 10px;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 6px;
		font-family: var(--font-body);
		font-size: 13px;
		line-height: 18px;
		color: var(--on-surface);
		outline: none;
		resize: vertical;
		box-sizing: border-box;
		transition:
			border-color var(--motion-state),
			background-color var(--motion-state),
			box-shadow var(--motion-state);
	}

	.custom-textarea::placeholder {
		color: var(--muted);
		font-weight: 400;
	}

	.custom-textarea:hover:not(:disabled) {
		border-color: var(--border-hover);
	}

	.custom-textarea:focus {
		border-color: var(--primary);
		background: var(--surface);
		box-shadow: 0 0 0 3px rgba(24, 24, 27, 0.08);
	}

	.custom-textarea:disabled {
		background: var(--surface-sidebar);
		color: var(--muted);
		cursor: not-allowed;
	}

	.custom-textarea--error {
		border-color: var(--rose-border);
		background: var(--rose-bg);
	}

	.field-error {
		font-size: 12px;
		line-height: 16px;
		font-weight: 500;
		color: var(--rose-text);
		margin: 0;
	}

	.field-hint {
		font-size: 12px;
		line-height: 16px;
		color: var(--muted);
		margin: 0;
	}
</style>
