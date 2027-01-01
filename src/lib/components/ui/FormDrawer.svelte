<script lang="ts">
	import type { Snippet } from 'svelte';
	import { fade, fly } from 'svelte/transition';

	let {
		open = $bindable(false),
		title = '',
		subtitle = '',
		size = 'md',
		onclose = () => {},
		children,
		footer
	}: {
		open: boolean;
		title?: string;
		subtitle?: string;
		size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
		onclose?: () => void;
		children?: Snippet;
		footer?: Snippet;
	} = $props();

	function handleOverlayClick() {
		open = false;
		onclose();
	}

	// Lock body scroll and close on Escape when drawer is open
	$effect(() => {
		if (open) {
			const scrollY = window.scrollY;
			document.body.style.overflow = 'hidden';
			document.body.style.position = 'fixed';
			document.body.style.top = `-${scrollY}px`;
			document.body.style.width = '100%';

			function handleKeydown(e: KeyboardEvent) {
				if (e.key === 'Escape') {
					handleOverlayClick();
				}
			}

			window.addEventListener('keydown', handleKeydown);

			return () => {
				window.removeEventListener('keydown', handleKeydown);
				document.body.style.overflow = '';
				document.body.style.position = '';
				document.body.style.top = '';
				document.body.style.width = '';
				window.scrollTo(0, scrollY);
			};
		}
	});
</script>

{#if open}
	<div
		class="drawer-overlay"
		transition:fade={{ duration: 150 }}
		onclick={handleOverlayClick}
		onwheel={(e) => e.stopPropagation()}
		role="presentation"
	>
		<aside
			class="form-drawer form-drawer--{size}"
			transition:fly={{ x: 400, duration: 200, opacity: 1 }}
			onclick={(e) => e.stopPropagation()}
			role="dialog"
			aria-modal="true"
			aria-labelledby="drawer-title"
		>
			<div class="form-drawer__header">
				<div class="drawer-heading">
					<h3 id="drawer-title" class="drawer-title">{title}</h3>
					{#if subtitle}
						<p class="drawer-subtitle">{subtitle}</p>
					{/if}
				</div>
				<button
					type="button"
					onclick={handleOverlayClick}
					class="btn-close-drawer"
					aria-label="Tutup panel"
				>
					<svg
						width="16"
						height="16"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						aria-hidden="true"
					>
						<line x1="18" y1="6" x2="6" y2="18" />
						<line x1="6" y1="6" x2="18" y2="18" />
					</svg>
				</button>
			</div>

			<div class="form-drawer__body">
				{#if children}
					{@render children()}
				{/if}
			</div>

			{#if footer}
				<div class="form-drawer__footer">
					{@render footer()}
				</div>
			{/if}
		</aside>
	</div>
{/if}

<style>
	.drawer-overlay {
		position: fixed;
		inset: 0;
		background: rgba(24, 24, 27, 0.2);
		z-index: 999;
		display: flex;
		justify-content: flex-end;
		animation: fadeIn 100ms ease-out;
		overscroll-behavior: contain;
	}

	.form-drawer {
		width: 100%;
		max-width: 560px;
		height: 100vh;
		min-height: 100vh;
		background: var(--surface);
		border-left: 1px solid var(--border);
		display: flex;
		flex-direction: column;
		animation: slideInRight 180ms cubic-bezier(0.2, 0, 0, 1);
		position: relative;
		box-sizing: border-box;
	}

	.form-drawer--sm {
		max-width: 440px;
	}
	.form-drawer--md {
		max-width: 560px;
	}
	.form-drawer--lg {
		max-width: 760px;
	}
	.form-drawer--xl {
		max-width: 960px;
	}
	.form-drawer--full {
		max-width: 100vw;
		border-left: none;
	}

	@keyframes fadeIn {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}

	@keyframes slideInRight {
		from {
			transform: translateX(100%);
		}
		to {
			transform: translateX(0);
		}
	}

	.form-drawer__header {
		padding: 16px 24px;
		border-bottom: 1px solid var(--border);
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 16px;
		background: var(--surface);
		position: sticky;
		top: 0;
		z-index: 2;
	}

	.drawer-heading {
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
	}

	.drawer-title {
		font-family: var(--font-body);
		font-size: 16px;
		font-weight: 600;
		line-height: 24px;
		letter-spacing: -0.2px;
		color: var(--on-surface);
		margin: 0;
	}

	.drawer-subtitle {
		font-family: var(--font-body);
		font-size: 13px;
		line-height: 18px;
		color: var(--muted);
		margin: 0;
	}

	.btn-close-drawer {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 28px;
		height: 28px;
		flex-shrink: 0;
		color: var(--muted);
		background: transparent;
		border: 1px solid transparent;
		border-radius: 6px;
		cursor: pointer;
		transition:
			background-color var(--motion-state),
			color var(--motion-state),
			border-color var(--motion-state);
	}

	.btn-close-drawer:hover {
		color: var(--on-surface);
		background: var(--surface-subtle);
		border-color: var(--border);
	}

	.form-drawer__body {
		flex: 1;
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: 24px;
	}

	.form-drawer__footer {
		position: sticky;
		bottom: 0;
		padding: 16px 24px;
		border-top: 1px solid var(--border);
		background: var(--surface);
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: 8px;
		z-index: 2;
	}

	@media (max-width: 640px) {
		.form-drawer {
			max-width: 100%;
		}

		.form-drawer__header {
			padding: 14px 16px;
		}

		.form-drawer__body {
			padding: 16px;
		}

		.form-drawer__footer {
			padding: 12px 16px;
		}
	}
</style>
