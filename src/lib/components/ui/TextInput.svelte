<script lang="ts">
	let {
		name = '',
		label = '',
		type = 'text',
		required = false,
		value = $bindable(''),
		placeholder = '',
		disabled = false,
		error = '',
		hint = '',
		id = '',
		clearable = false
	}: {
		name?: string;
		label?: string;
		type?: string;
		required?: boolean;
		value?: string;
		placeholder?: string;
		disabled?: boolean;
		error?: string;
		hint?: string;
		id?: string;
		clearable?: boolean;
	} = $props();

	let showPassword = $state(false);
</script>

<div class="text-input-field">
	{#if label}
		<label for={id || name} class="field-label">
			{label}
			{#if required}<span class="req-star" aria-hidden="true">*</span>{/if}
		</label>
	{/if}

	<div class="input-wrap">
		<input
			type={type === 'password' ? (showPassword ? 'text' : 'password') : type}
			{name}
			id={id || name}
			bind:value
			{placeholder}
			{disabled}
			{required}
			class="custom-input"
			class:custom-input--has-action={type === 'password' || (clearable && value)}
			class:custom-input--error={!!error}
		/>

		{#if type === 'password' && !disabled}
			<button
				type="button"
				class="toggle-pwd-btn"
				onclick={() => (showPassword = !showPassword)}
				title={showPassword ? 'Sembunyikan password' : 'Lihat password'}
				tabindex="-1"
			>
				{#if showPassword}
					<svg
						width="16"
						height="16"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="1.75"
						stroke-linecap="round"
						stroke-linejoin="round"
					>
						<path
							d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"
						/>
						<line x1="1" y1="1" x2="23" y2="23" />
					</svg>
				{:else}
					<svg
						width="16"
						height="16"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="1.75"
						stroke-linecap="round"
						stroke-linejoin="round"
					>
						<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
						<circle cx="12" cy="12" r="3" />
					</svg>
				{/if}
			</button>
		{:else if clearable && value && !disabled}
			<button type="button" class="clear-btn" onclick={() => (value = '')} title="Hapus teks">
				<svg
					width="14"
					height="14"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
				>
					<line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
				</svg>
			</button>
		{/if}
	</div>

	{#if error}
		<p class="field-error">{error}</p>
	{:else if hint}
		<p class="field-hint">{hint}</p>
	{/if}
</div>

<style>
	.text-input-field {
		display: flex;
		flex-direction: column;
		gap: 6px;
		width: 100%;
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

	.input-wrap {
		position: relative;
		display: flex;
		align-items: center;
		width: 100%;
	}

	.custom-input {
		width: 100%;
		height: 36px;
		padding: 0 10px;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 6px;
		font-family: var(--font-body);
		font-size: 13px;
		line-height: 18px;
		color: var(--on-surface);
		outline: none;
		box-sizing: border-box;
		transition:
			border-color var(--motion-state),
			background-color var(--motion-state),
			box-shadow var(--motion-state);
	}

	.custom-input::placeholder {
		color: var(--muted);
		font-weight: 400;
	}

	.custom-input:hover:not(:disabled) {
		border-color: var(--border-hover);
	}

	.custom-input:focus {
		border-color: var(--primary);
		background: var(--surface);
		box-shadow: 0 0 0 3px rgba(24, 24, 27, 0.08);
	}

	.custom-input:disabled {
		background: var(--surface-sidebar);
		color: var(--muted);
		cursor: not-allowed;
	}

	.custom-input--has-action {
		padding-right: 36px;
	}

	.custom-input--error {
		border-color: var(--rose-border);
		background: var(--rose-bg);
	}

	.clear-btn,
	.toggle-pwd-btn {
		position: absolute;
		right: 6px;
		border: none;
		background: transparent;
		color: var(--muted);
		cursor: pointer;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 28px;
		height: 28px;
		padding: 0;
		border-radius: 4px;
		transition:
			color var(--motion-state),
			background-color var(--motion-state);
	}

	.clear-btn:hover,
	.toggle-pwd-btn:hover {
		color: var(--on-surface);
		background: var(--surface-subtle);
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
