<script lang="ts">
	interface Option {
		value: string | number;
		label: string;
		description?: string;
		badge?: string;
	}

	let {
		name = '',
		label = '',
		required = false,
		options = [],
		value = $bindable(null),
		placeholder = 'Pilih opsiâ€¦',
		searchable = true,
		disabled = false,
		error = '',
		id = '',
		direction = 'down',
		onchange
	}: {
		name?: string;
		label?: string;
		required?: boolean;
		options: Option[];
		value?: string | number | null;
		placeholder?: string;
		searchable?: boolean;
		disabled?: boolean;
		error?: string;
		id?: string;
		direction?: 'down' | 'up';
		onchange?: (value: string | number | null) => void;
	} = $props();

	let isOpen = $state(false);
	let searchQuery = $state('');
	let containerEl = $state<HTMLDivElement | null>(null);

	let selectedOption = $derived(options.find((o) => String(o.value) === String(value)) ?? null);

	let filteredOptions = $derived(
		searchable && searchQuery.trim()
			? options.filter(
					(o) =>
						o.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
						(o.description?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false)
				)
			: options
	);

	function toggleOpen() {
		if (disabled) return;
		if (!isOpen) {
			if (typeof window !== 'undefined') {
				window.dispatchEvent(
					new CustomEvent('nlc:close-popovers', { detail: { source: containerEl } })
				);
			}
			isOpen = true;
		} else {
			isOpen = false;
		}
	}

	function selectOption(opt: Option) {
		value = opt.value;
		isOpen = false;
		searchQuery = '';
		if (onchange) {
			onchange(opt.value);
		}
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape' && isOpen) {
			isOpen = false;
		}
	}

	// Capture-phase document click listener to ensure popover closes when clicking anywhere outside (including inside drawers/modals)
	$effect(() => {
		if (!isOpen) return;

		function handleOutsideClick(e: Event) {
			if (containerEl && !containerEl.contains(e.target as Node)) {
				isOpen = false;
			}
		}

		if (typeof window !== 'undefined') {
			document.addEventListener('pointerdown', handleOutsideClick, true);
			document.addEventListener('click', handleOutsideClick, true);
			return () => {
				document.removeEventListener('pointerdown', handleOutsideClick, true);
				document.removeEventListener('click', handleOutsideClick, true);
			};
		}
	});
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="select-field" bind:this={containerEl}>
	{#if label}
		<label for={id || name} class="field-label">
			{label}
			{#if required}<span class="req-star" aria-hidden="true">*</span>{/if}
		</label>
	{/if}

	<!-- Hidden input for standard HTML form POST compatibility -->
	{#if name}
		<input type="hidden" {name} value={value ?? ''} {required} />
	{/if}

	<!-- Trigger Button -->
	<button
		type="button"
		id={id || name}
		class="select-trigger"
		class:select-trigger--open={isOpen}
		class:select-trigger--error={!!error}
		{disabled}
		onclick={toggleOpen}
		aria-haspopup="listbox"
		aria-expanded={isOpen}
	>
		<span class="trigger-label" class:trigger-placeholder={!selectedOption}>
			{selectedOption ? selectedOption.label : placeholder}
		</span>
		<span class="trigger-chevron" class:trigger-chevron--open={isOpen}>
			<svg
				width="16"
				height="16"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2.5"
			>
				<polyline points="6 9 12 15 18 9" />
			</svg>
		</span>
	</button>

	{#if error}
		<p class="field-error">{error}</p>
	{/if}

	<!-- Floating Dropdown Popover -->
	{#if isOpen}
		<div
			class="dropdown-popover"
			class:dropdown-popover--up={direction === 'up'}
			role="listbox"
			tabIndex={-1}
		>
			{#if searchable && options.length > 5}
				<div class="search-box">
					<svg
						width="14"
						height="14"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						class="search-icon"
					>
						<circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
					</svg>
					<!-- svelte-ignore a11y_autofocus -->
					<input
						type="text"
						bind:value={searchQuery}
						placeholder="Cari..."
						class="search-input"
						autofocus
					/>
				</div>
			{/if}

			<div class="options-list">
				{#if filteredOptions.length === 0}
					<div class="no-options">Opsi tidak ditemukan</div>
				{:else}
					{#each filteredOptions as opt}
						{@const isSelected = String(opt.value) === String(value)}
						<button
							type="button"
							class="option-item"
							class:option-item--selected={isSelected}
							onclick={() => selectOption(opt)}
							role="option"
							aria-selected={isSelected}
						>
							<div class="option-text">
								<div class="option-label">
									{opt.label}
									{#if opt.badge}
										<span class="option-badge">{opt.badge}</span>
									{/if}
								</div>
								{#if opt.description}
									<div class="option-desc">{opt.description}</div>
								{/if}
							</div>
							{#if isSelected}
								<span class="check-mark">
									<svg
										width="14"
										height="14"
										viewBox="0 0 24 24"
										fill="none"
										stroke="currentColor"
										stroke-width="3"
									>
										<polyline points="20 6 9 17 4 12" />
									</svg>
								</span>
							{/if}
						</button>
					{/each}
				{/if}
			</div>
		</div>
	{/if}
</div>

<style>
	.select-field {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 6px;
		width: 100%;
		min-width: 0;
		box-sizing: border-box;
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
		min-width: 0;
	}

	.req-star {
		color: var(--rose-text);
	}

	.select-trigger {
		width: 100%;
		min-width: 0;
		height: 36px;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		padding: 0 10px;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 6px;
		font-family: var(--font-body);
		font-size: 13px;
		line-height: 18px;
		color: var(--on-surface);
		cursor: pointer;
		text-align: left;
		outline: none;
		transition:
			border-color var(--motion-state),
			background-color var(--motion-state),
			box-shadow var(--motion-state);
	}

	.select-trigger:hover:not(:disabled) {
		border-color: var(--border-hover);
	}

	.select-trigger:focus-visible {
		outline: 2px solid var(--primary);
		outline-offset: 2px;
	}

	.select-trigger:disabled {
		background: var(--surface-sidebar);
		color: var(--muted);
		cursor: not-allowed;
	}

	.select-trigger--open {
		border-color: var(--primary);
		background: var(--surface);
		box-shadow: 0 0 0 3px rgba(24, 24, 27, 0.08);
	}

	.select-trigger--error {
		border-color: var(--rose-border);
		background: var(--rose-bg);
	}

	.trigger-label {
		font-weight: 400;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		flex: 1;
		min-width: 0;
	}

	.trigger-placeholder {
		color: var(--muted);
	}

	.trigger-chevron {
		color: var(--muted);
		display: flex;
		align-items: center;
		transition: transform var(--motion-state);
		flex-shrink: 0;
	}

	.trigger-chevron--open {
		transform: rotate(180deg);
		color: var(--on-surface);
	}

	.field-error {
		font-size: 12px;
		line-height: 16px;
		font-weight: 500;
		color: var(--rose-text);
		margin: 0;
	}

	/* Popover */
	.dropdown-popover {
		position: absolute;
		top: calc(100% + 4px);
		left: 0;
		right: 0;
		z-index: 1000;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 8px;
		box-shadow:
			0 4px 16px rgba(24, 24, 27, 0.08),
			0 1px 3px rgba(24, 24, 27, 0.04);
		overflow: hidden;
		animation: popoverEnter 100ms ease-out;
		max-height: 280px;
		display: flex;
		flex-direction: column;
	}

	.dropdown-popover--up {
		top: auto;
		bottom: calc(100% + 4px);
	}

	@keyframes popoverEnter {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}

	.search-box {
		padding: 8px;
		border-bottom: 1px solid var(--border);
		position: relative;
		display: flex;
		align-items: center;
		background: var(--surface);
	}

	.search-icon {
		position: absolute;
		left: 16px;
		color: var(--muted);
	}

	.search-input {
		width: 100%;
		height: 30px;
		padding: 0 8px 0 28px;
		border: 1px solid var(--border);
		border-radius: 6px;
		font-family: var(--font-body);
		font-size: 12px;
		color: var(--on-surface);
		background: var(--surface);
		outline: none;
	}

	.search-input:focus {
		border-color: var(--primary);
	}

	.options-list {
		overflow-y: auto;
		padding: 4px;
		display: flex;
		flex-direction: column;
		gap: 1px;
	}

	.no-options {
		padding: 12px;
		text-align: center;
		font-size: 12px;
		color: var(--muted);
	}

	.option-item {
		width: 100%;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		padding: 8px;
		border-radius: 6px;
		border: none;
		background: transparent;
		color: var(--on-surface);
		font-family: var(--font-body);
		font-size: 13px;
		line-height: 18px;
		text-align: left;
		cursor: pointer;
		transition: background-color var(--motion-state);
	}

	.option-item:hover {
		background: var(--surface-subtle);
	}

	.option-item--selected {
		background: var(--surface-subtle);
		font-weight: 600;
	}

	.option-text {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}

	.option-label {
		display: flex;
		align-items: center;
		gap: 6px;
	}

	.option-badge {
		font-family: var(--font-mono);
		font-size: 11px;
		font-weight: 500;
		line-height: 16px;
		padding: 0 6px;
		border-radius: 9999px;
		background: var(--surface-subtle);
		border: 1px solid var(--border);
		color: var(--on-surface-subtle);
	}

	.option-desc {
		font-size: 12px;
		line-height: 16px;
		color: var(--muted);
	}

	.check-mark {
		color: var(--on-surface);
		display: flex;
		align-items: center;
		flex-shrink: 0;
	}
</style>
