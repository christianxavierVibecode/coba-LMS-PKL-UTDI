<script lang="ts">
	import { toast } from '$lib/stores/toast';

	let touchStartY = 0;
	let touchStartX = 0;

	function handleTouchStart(e: TouchEvent) {
		touchStartY = e.touches[0].clientY;
		touchStartX = e.touches[0].clientX;
	}

	function handleTouchEnd(e: TouchEvent, id: string) {
		const touchEndY = e.changedTouches[0].clientY;
		const touchEndX = e.changedTouches[0].clientX;
		const diffY = touchEndY - touchStartY;
		const diffX = Math.abs(touchEndX - touchStartX);

		// Swipe up (diffY < -30) or horizontal swipe (diffX > 60) dismisses toast on mobile
		if (diffY < -30 || diffX > 60) {
			toast.remove(id);
		}
	}
</script>

<div class="toast-container" aria-live="polite" aria-atomic="true">
	{#each $toast as item (item.id)}
		<div
			class="toast-card toast-card--{item.type}"
			role="status"
			ontouchstart={handleTouchStart}
			ontouchend={(e) => handleTouchEnd(e, item.id)}
		>
			<div class="toast-icon">
				{#if item.type === 'success'}
					<svg
						width="16"
						height="16"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline
							points="22 4 12 14.01 9 11.01"
						/></svg
					>
				{:else if item.type === 'error'}
					<svg
						width="16"
						height="16"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						><circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line
							x1="9"
							y1="9"
							x2="15"
							y2="15"
						/></svg
					>
				{:else if item.type === 'warning'}
					<svg
						width="16"
						height="16"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						><path
							d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"
						/><line x1="12" y1="9" x2="12" y2="13" /><line
							x1="12"
							y1="17"
							x2="12.01"
							y2="17"
						/></svg
					>
				{:else}
					<svg
						width="16"
						height="16"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						><circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line
							x1="12"
							y1="8"
							x2="12.01"
							y2="8"
						/></svg
					>
				{/if}
			</div>

			<div class="toast-body">
				{#if item.title}
					<div class="toast-title">{item.title}</div>
				{/if}
				<div class="toast-msg">{item.message}</div>
			</div>

			<button
				type="button"
				onclick={() => toast.remove(item.id)}
				class="toast-close"
				aria-label="Tutup notifikasi"
			>
				<svg
					width="14"
					height="14"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg
				>
			</button>
		</div>
	{/each}
</div>

<style>
	.toast-container {
		position: fixed;
		bottom: 24px;
		right: 24px;
		z-index: 99990;
		display: flex;
		flex-direction: column;
		gap: 8px;
		max-width: 360px;
		width: calc(100% - 32px);
		pointer-events: none;
	}

	.toast-card {
		pointer-events: auto;
		display: flex;
		align-items: flex-start;
		gap: 10px;
		padding: 12px 14px;
		background: var(--surface);
		border-radius: 8px;
		border: 1px solid var(--border);
		box-shadow:
			0 4px 16px rgba(24, 24, 27, 0.08),
			0 1px 3px rgba(24, 24, 27, 0.04);
		animation: toastEnter 180ms cubic-bezier(0.2, 0, 0, 1);
		transition: opacity var(--motion-state);
		user-select: none;
		-webkit-user-select: none;
	}

	@keyframes toastEnter {
		from {
			opacity: 0;
			transform: translateY(4px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	.toast-icon {
		width: 28px;
		height: 28px;
		border-radius: 6px;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		background: var(--surface-subtle);
		color: var(--on-surface-subtle);
	}

	.toast-card--success .toast-icon {
		color: var(--emerald-text);
		background: var(--emerald-bg);
	}
	.toast-card--error .toast-icon {
		color: var(--rose-text);
		background: var(--rose-bg);
	}
	.toast-card--warning .toast-icon {
		color: var(--amber-text);
		background: var(--amber-bg);
	}
	.toast-card--info .toast-icon {
		color: var(--on-surface-subtle);
		background: var(--surface-subtle);
	}

	.toast-body {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}

	.toast-title {
		font-family: var(--font-body);
		font-size: 13px;
		font-weight: 600;
		line-height: 18px;
		color: var(--on-surface);
	}

	.toast-msg {
		font-family: var(--font-body);
		font-size: 12px;
		line-height: 16px;
		color: var(--on-surface-subtle);
	}

	.toast-close {
		border: none;
		background: transparent;
		color: var(--muted);
		cursor: pointer;
		padding: 4px;
		border-radius: 4px;
		display: flex;
		align-items: center;
		justify-content: center;
		transition:
			background-color var(--motion-state),
			color var(--motion-state);
		flex-shrink: 0;
	}

	.toast-close:hover {
		background: var(--surface-subtle);
		color: var(--on-surface);
	}

	@media (max-width: 640px) {
		.toast-container {
			top: 68px;
			bottom: auto;
			left: 50%;
			right: auto;
			transform: translateX(-50%);
			width: calc(100vw - 24px);
			max-width: 440px;
		}
	}
</style>
