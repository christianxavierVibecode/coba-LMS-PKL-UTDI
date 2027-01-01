<script lang="ts">
	interface Props {
		currentPage: number;
		totalPages: number;
		totalItems?: number;
		pageSize?: number;
		onPageChange: (page: number) => void;
	}

	let { currentPage, totalPages, totalItems, pageSize, onPageChange }: Props = $props();

	let startItem = $derived(pageSize && totalItems ? (currentPage - 1) * pageSize + 1 : undefined);
	let endItem = $derived(
		pageSize && totalItems ? Math.min(currentPage * pageSize, totalItems) : undefined
	);
</script>

{#if totalPages > 1}
	<div class="pagination-footer-bar">
		<div class="pagination-info">
			{#if startItem !== undefined && endItem !== undefined && totalItems !== undefined}
				<span
					>Menampilkan <strong>{startItem}-{endItem}</strong> dari <strong>{totalItems}</strong> data</span
				>
			{:else}
				<span>Halaman <strong>{currentPage}</strong> dari <strong>{totalPages}</strong></span>
			{/if}
		</div>

		<div class="pagination-controls">
			<button
				type="button"
				class="btn-pagination-nav"
				disabled={currentPage <= 1}
				onclick={() => onPageChange(currentPage - 1)}
			>
				Sebelumnya
			</button>

			<span class="pagination-page-indicator">
				{currentPage} / {totalPages}
			</span>

			<button
				type="button"
				class="btn-pagination-nav"
				disabled={currentPage >= totalPages}
				onclick={() => onPageChange(currentPage + 1)}
			>
				Berikutnya
			</button>
		</div>
	</div>
{/if}

<style>
	.pagination-footer-bar {
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 8px;
		padding: 12px 16px;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		width: 100%;
		box-sizing: border-box;
		flex-wrap: wrap;
	}

	.pagination-info {
		font-family: var(--font-body);
		font-size: 12px;
		line-height: 16px;
		color: var(--muted);
		font-variant-numeric: tabular-nums;
	}

	.pagination-info strong {
		font-family: var(--font-mono);
		font-weight: 500;
		color: var(--on-surface);
	}

	.pagination-controls {
		display: flex;
		align-items: center;
		gap: 8px;
	}

	.btn-pagination-nav {
		height: 32px;
		padding: 0 10px;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 6px;
		font-family: var(--font-body);
		font-size: 12px;
		font-weight: 500;
		line-height: 16px;
		color: var(--on-surface);
		cursor: pointer;
		transition:
			background-color var(--motion-state),
			border-color var(--motion-state);
	}

	.btn-pagination-nav:hover:not(:disabled) {
		background: var(--surface-sidebar);
		border-color: var(--border-hover);
	}

	.btn-pagination-nav:disabled {
		opacity: 0.4;
		cursor: not-allowed;
	}

	.pagination-page-indicator {
		font-family: var(--font-mono);
		font-size: 12px;
		font-weight: 500;
		line-height: 16px;
		color: var(--on-surface-subtle);
		font-variant-numeric: tabular-nums;
	}
</style>
