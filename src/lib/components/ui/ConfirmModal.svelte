<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		open = $bindable(false),
		title = 'Konfirmasi tindakan',
		message = 'Apakah Anda yakin ingin melanjutkan tindakan ini?',
		confirmText = 'Konfirmasi',
		cancelText = 'Batal',
		saveText = '',
		variant = 'danger',
		loading = false,
		saveLoading = false,
		onconfirm,
		oncancel,
		onsave,
		children
	}: {
		open?: boolean;
		title?: string;
		message?: string;
		confirmText?: string;
		cancelText?: string;
		saveText?: string;
		variant?: 'danger' | 'warning' | 'info';
		loading?: boolean;
		saveLoading?: boolean;
		onconfirm?: () => void;
		oncancel?: () => void;
		onsave?: () => void;
		children?: Snippet;
	} = $props();

	function handleCancel() {
		if (loading || saveLoading) return;
		open = false;
		oncancel?.();
	}

	function handleConfirm() {
		if (loading || saveLoading) return;
		onconfirm?.();
	}

	function handleSave() {
		if (loading || saveLoading) return;
		onsave?.();
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape' && open) {
			handleCancel();
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

{#if open}
	<!-- svelte-ignore a11y_click_events_have_key_events -->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="modal-scrim"
		onclick={(e) => e.target === e.currentTarget && handleCancel()}
		role="dialog"
		aria-modal="true"
		aria-label={title}
	>
		<div class="confirm-card">
			<div class="content-body">
				<h2 class="confirm-title">{title}</h2>
				<p class="confirm-msg">{message}</p>
				{#if children}
					<div class="confirm-children">
						{@render children()}
					</div>
				{/if}
			</div>

			<div class="confirm-actions">
				<button
					type="button"
					onclick={handleCancel}
					disabled={loading || saveLoading}
					class="btn-cancel"
				>
					{cancelText}
				</button>
				{#if saveText}
					<button
						type="button"
						onclick={handleSave}
						disabled={loading || saveLoading}
						class="btn-save-modal"
					>
						{#if saveLoading}
							<svg
								class="spin-icon"
								width="14"
								height="14"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								stroke-width="2"><path d="M21 12a9 9 0 1 1-6.219-8.56" /></svg
							>
							Menyimpan...
						{:else}
							{saveText}
						{/if}
					</button>
				{/if}
				<button
					type="button"
					onclick={handleConfirm}
					disabled={loading || saveLoading}
					class="btn-confirm btn-confirm--{variant}"
				>
					{#if loading}
						<svg
							class="spin-icon"
							width="14"
							height="14"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"><path d="M21 12a9 9 0 1 1-6.219-8.56" /></svg
						>
						Memproses...
					{:else}
						{confirmText}
					{/if}
				</button>
			</div>
		</div>
	</div>
{/if}

<style>
	.modal-scrim {
		position: fixed;
		inset: 0;
		z-index: 100000;
		background: rgba(24, 24, 27, 0.2);
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 24px;
		animation: fadeIn 100ms ease-out;
	}

	@keyframes fadeIn {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}

	.confirm-card {
		width: 100%;
		max-width: 440px;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 12px;
		padding: 24px;
		box-shadow:
			0 8px 24px rgba(24, 24, 27, 0.1),
			0 2px 6px rgba(24, 24, 27, 0.04);
		display: flex;
		flex-direction: column;
		gap: 24px;
		box-sizing: border-box;
		animation: modalEnter 180ms cubic-bezier(0.2, 0, 0, 1);
	}

	@keyframes modalEnter {
		from {
			opacity: 0;
			transform: translateY(4px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	.content-body {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.confirm-title {
		font-family: var(--font-body);
		font-size: 16px;
		font-weight: 600;
		line-height: 24px;
		letter-spacing: -0.2px;
		color: var(--on-surface);
		margin: 0;
	}

	.confirm-msg {
		font-family: var(--font-body);
		font-size: 13px;
		line-height: 18px;
		color: var(--on-surface-subtle);
		margin: 0;
	}

	.confirm-children {
		margin-top: 8px;
	}

	.confirm-actions {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: 8px;
	}

	.btn-cancel,
	.btn-save-modal,
	.btn-confirm {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 6px;
		height: 36px;
		padding: 0 14px;
		border-radius: 6px;
		font-family: var(--font-body);
		font-size: 13px;
		font-weight: 500;
		line-height: 18px;
		cursor: pointer;
		white-space: nowrap;
		transition:
			background-color var(--motion-state),
			border-color var(--motion-state),
			color var(--motion-state);
	}

	.btn-cancel {
		border: 1px solid var(--border);
		background: var(--surface);
		color: var(--on-surface);
	}

	.btn-cancel:hover:not(:disabled) {
		background: var(--surface-subtle);
		border-color: var(--border-hover);
	}

	.btn-save-modal {
		border: 1px solid var(--border);
		background: var(--surface);
		color: var(--on-surface);
	}

	.btn-save-modal:hover:not(:disabled) {
		background: var(--surface-subtle);
		border-color: var(--border-hover);
	}

	.btn-confirm {
		border: 1px solid var(--primary);
		background: var(--primary);
		color: var(--on-primary);
	}

	.btn-confirm:hover:not(:disabled) {
		background: var(--primary-hover);
		border-color: var(--primary-hover);
	}

	.btn-confirm--danger {
		border-color: var(--rose-text);
		background: var(--rose-text);
	}

	.btn-confirm--danger:hover:not(:disabled) {
		border-color: #9f1239;
		background: #9f1239;
	}

	.btn-confirm--warning {
		border-color: var(--amber-text);
		background: var(--amber-text);
	}

	.btn-confirm--warning:hover:not(:disabled) {
		border-color: #92400e;
		background: #92400e;
	}

	.btn-confirm--info {
		border-color: var(--primary);
		background: var(--primary);
	}

	.btn-cancel:disabled,
	.btn-save-modal:disabled,
	.btn-confirm:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.spin-icon {
		animation: spin 1s linear infinite;
	}

	@keyframes spin {
		from {
			transform: rotate(0deg);
		}
		to {
			transform: rotate(360deg);
		}
	}
</style>
