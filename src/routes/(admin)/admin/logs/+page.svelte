<script lang="ts">
	import { goto } from '$app/navigation';
	import { enhance } from '$app/forms';
	import PageHeaderCard from '$lib/components/ui/PageHeaderCard.svelte';
	import FilterBar from '$lib/components/ui/FilterBar.svelte';
	import FormDrawer from '$lib/components/ui/FormDrawer.svelte';
	import ConfirmModal from '$lib/components/ui/ConfirmModal.svelte';
	import EmptyState from '$lib/components/ui/EmptyState.svelte';
	import PaginationFooter from '$lib/components/ui/PaginationFooter.svelte';

	let { data, form } = $props();
	let searchQuery = $state(data.filters.q);
	let actionFilter = $state(data.filters.action);
	let entityFilter = $state(data.filters.entity);
	let fromDate = $state(data.filters.from);
	let toDate = $state(data.filters.to);

	let retentionDays = $state('');
	let purgeOpen = $state(false);
	let purgeForm = $state<HTMLFormElement | null>(null);
	let purgeLoading = $state(false);

	let detail = $state<any | null>(null);
	let detailOpen = $state(false);
	let jsonText = $derived(JSON.stringify(detail?.metadata ?? null, null, 2));

	const actionOptions = [
		{ value: '', label: 'Semua aksi' },
		{ value: 'LOGIN', label: 'LOGIN' },
		{ value: 'LOGIN_FAILED', label: 'LOGIN_FAILED' },
		{ value: 'LOGOUT', label: 'LOGOUT' },
		{ value: 'USER_CREATE', label: 'USER_CREATE' },
		{ value: 'USER_UPDATE', label: 'USER_UPDATE' },
		{ value: 'USER_DEACTIVATE', label: 'USER_DEACTIVATE' },
		{ value: 'USER_REACTIVATE', label: 'USER_REACTIVATE' },
		{ value: 'TRACK_CREATE', label: 'TRACK_CREATE' },
		{ value: 'TRACK_UPDATE', label: 'TRACK_UPDATE' },
		{ value: 'TRACK_PUBLISH', label: 'TRACK_PUBLISH' },
		{ value: 'TRACK_UNPUBLISH', label: 'TRACK_UNPUBLISH' },
		{ value: 'TRACK_DELETE', label: 'TRACK_DELETE' },
		{ value: 'PHASE_CREATE', label: 'PHASE_CREATE' },
		{ value: 'PHASE_UPDATE', label: 'PHASE_UPDATE' },
		{ value: 'PHASE_DELETE', label: 'PHASE_DELETE' },
		{ value: 'SUB_PHASE_CREATE', label: 'SUB_PHASE_CREATE' },
		{ value: 'SUB_PHASE_UPDATE', label: 'SUB_PHASE_UPDATE' },
		{ value: 'SUB_PHASE_DELETE', label: 'SUB_PHASE_DELETE' },
		{ value: 'MATERIAL_CREATE', label: 'MATERIAL_CREATE' },
		{ value: 'MATERIAL_UPDATE', label: 'MATERIAL_UPDATE' },
		{ value: 'MATERIAL_DELETE', label: 'MATERIAL_DELETE' },
		{ value: 'API_LOGIN', label: 'API_LOGIN' },
		{ value: 'API_LOGIN_FAILED', label: 'API_LOGIN_FAILED' },
		{ value: 'LOG_RETENTION_DELETE', label: 'LOG_RETENTION_DELETE' }
	];

	const retentionOptions = [
		{ value: '', label: 'Jangan hapus' },
		{ value: '15', label: 'Lebih dari 15 hari' },
		{ value: '30', label: 'Lebih dari 30 hari' },
		{ value: '60', label: 'Lebih dari 60 hari' },
		{ value: '90', label: 'Lebih dari 90 hari' }
	];

	function applyFilters(page = 1) {
		const params = new URLSearchParams();
		if (searchQuery.trim()) params.set('q', searchQuery.trim());
		if (actionFilter) params.set('action', actionFilter);
		if (entityFilter) params.set('entity', entityFilter);
		if (fromDate) params.set('from', fromDate);
		if (toDate) params.set('to', toDate);
		if (page > 1) params.set('page', String(page));
		goto(`/admin/logs?${params.toString()}`, { keepFocus: true });
	}

	function formatDate(value: string | Date) {
		return new Date(value).toLocaleString('id-ID');
	}

	function copyJson() {
		if (!detail) return;
		navigator.clipboard.writeText(JSON.stringify(detail.metadata ?? null, null, 2));
	}

	function askPurge() {
		if (!retentionDays) return;
		purgeOpen = true;
	}

	function confirmPurge() {
		if (!purgeForm || !retentionDays) return;
		purgeOpen = false;
		purgeForm.requestSubmit();
	}
</script>

<svelte:head>
	<title>Log Sistem - Admin</title>
</svelte:head>

<PageHeaderCard
	title="Log Sistem"
	subtitle="Riwayat aksi pengguna. Log dapat dibaca dan dibersihkan menurut retensi."
	breadcrumbs={[{ label: 'Admin', href: '/admin/users' }, { label: 'Log Sistem' }]}
/>

<FilterBar stacked>
	{#snippet search()}
		<input
			class="field-input"
			type="search"
			placeholder="Cari pelaku atau email..."
			bind:value={searchQuery}
			onkeydown={(e) => e.key === 'Enter' && applyFilters()}
		/>
	{/snippet}
	{#snippet filters()}
		<div class="filters-row">
			<div class="select-wrap">
				<select class="field-input" bind:value={actionFilter} onchange={() => applyFilters()}>
					{#each actionOptions as option (option.value)}
						<option value={option.value}>{option.label || option.value}</option>
					{/each}
				</select>
				<span class="select-chevron" aria-hidden="true">
					<svg
						width="14"
						height="14"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2.5"
					>
						<polyline points="6 9 12 15 18 9" />
					</svg>
				</span>
			</div>
			<div class="date-filters">
				<input class="field-input" type="date" bind:value={fromDate} aria-label="Dari tanggal" />
				<span aria-hidden="true">s.d.</span>
				<input class="field-input" type="date" bind:value={toDate} aria-label="Sampai tanggal" />
			</div>
			<button type="button" class="btn-primary" onclick={() => applyFilters()}>Terapkan</button>
		</div>
	{/snippet}
</FilterBar>

<div class="retention-card">
	<form
		bind:this={purgeForm}
		method="POST"
		action="?/purge"
		use:enhance={() => {
			purgeLoading = true;
			return async ({ update }) => {
				await update();
				purgeLoading = false;
			};
		}}
		class="retention-form"
	>
		<input type="hidden" name="days" value={retentionDays} />
		<div class="retention-copy">
			<strong>Retensi log</strong>
			<span
				>Hapus permanen log yang dibuat lebih dari periode ini. Data aplikasi tidak ikut terhapus.</span
			>
		</div>
		<div class="retention-controls">
			<div class="select-wrap compact">
				<select
					id="retention-days"
					class="field-input"
					bind:value={retentionDays}
					onchange={(e) => (retentionDays = e.currentTarget.value)}
					aria-label="Retensi log"
				>
					{#each retentionOptions as option (option.value)}
						<option value={option.value}>{option.label}</option>
					{/each}
				</select>
				<span class="select-chevron" aria-hidden="true">
					<svg
						width="14"
						height="14"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2.5"
					>
						<polyline points="6 9 12 15 18 9" />
					</svg>
				</span>
			</div>
			<button type="button" class="btn-ghost danger" onclick={askPurge} disabled={!retentionDays}>
				Hapus log
			</button>
			<button type="submit" class="visually-hidden" tabindex="-1">Hapus log</button>
		</div>
	</form>

	{#if form?.success}
		<div class="flash flash-success" role="status">{form.success}</div>
	{/if}
	{#if form?.error}
		<div class="flash flash-error" role="alert">{form.error}</div>
	{/if}
</div>

{#if data.items.length === 0}
	<EmptyState title="Belum ada log" description="Aksi yang tercatat akan muncul di sini." />
{:else}
	<div class="table-wrap">
		<table class="data-table">
			<thead>
				<tr>
					<th>Waktu</th>
					<th>Pelaku</th>
					<th>Aksi</th>
					<th>Entitas</th>
					<th>Target</th>
					<th class="col-detail">Detail</th>
				</tr>
			</thead>
			<tbody>
				{#each data.items as log (log.id)}
					<tr>
						<td>{formatDate(log.createdAt)}</td>
						<td>
							{log.actorNameSnapshot ?? log.actorId ?? 'Sistem'}
							<div class="sub-text">{log.actorEmailSnapshot ?? ''}</div>
						</td>
						<td><span class="badge badge-primary">{log.action}</span></td>
						<td>{log.targetEntity}</td>
						<td>{log.targetId ?? '-'}</td>
						<td
							><button
								type="button"
								class="btn-ghost"
								onclick={() => {
									detail = log;
									detailOpen = true;
								}}>Lihat</button
							></td
						>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>

	<PaginationFooter
		currentPage={data.page}
		totalPages={data.totalPages}
		totalItems={data.total}
		pageSize={data.pageSize}
		onPageChange={(p) => applyFilters(p)}
	/>
{/if}

<FormDrawer bind:open={detailOpen} title="Detail log" size="md" onclose={() => (detail = null)}>
	{#if detail}
		<div class="detail-grid">
			<div>
				<span class="label">Waktu</span>
				<p>{formatDate(detail.createdAt)}</p>
			</div>
			<div>
				<span class="label">Aksi</span>
				<p>{detail.action}</p>
			</div>
			<div>
				<span class="label">Entitas</span>
				<p>{detail.targetEntity}</p>
			</div>
			<div>
				<span class="label">Target ID</span>
				<p>{detail.targetId ?? '-'}</p>
			</div>
			<div>
				<span class="label">Pelaku</span>
				<p>{detail.actorNameSnapshot ?? 'Sistem'}</p>
			</div>
			<div>
				<span class="label">Email</span>
				<p>{detail.actorEmailSnapshot ?? '-'}</p>
			</div>
		</div>
		<textarea class="json-box" rows="12" readonly>{jsonText}</textarea>
		<button type="button" class="btn-primary" onclick={copyJson}>Salin JSON</button>
	{/if}
</FormDrawer>

<ConfirmModal
	bind:open={purgeOpen}
	title="Hapus log retensi?"
	message={`Log yang dibuat lebih dari ${retentionDays || '0'} hari akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.`}
	confirmText="Hapus log"
	loading={purgeLoading}
	oncancel={() => (purgeOpen = false)}
	onconfirm={confirmPurge}
/>

<style>
	.filters-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
		width: 100%;
		min-width: 0;
	}

	.select-wrap {
		position: relative;
		display: block;
		flex: 0 1 260px;
		min-width: 0;
	}

	.select-wrap.compact {
		flex: 0 1 220px;
	}

	.select-wrap .field-input {
		width: 100%;
		padding-right: 34px;
	}

	.select-chevron {
		position: absolute;
		top: 50%;
		right: 10px;
		transform: translateY(-50%);
		display: flex;
		color: var(--muted);
		pointer-events: none;
	}

	.date-filters {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px;
		flex: 1 1 260px;
		min-width: 220px;
	}

	.date-filters .field-input {
		flex: 1 1 0;
		width: auto;
		min-width: 0;
	}

	.retention-card {
		display: flex;
		flex-direction: column;
		gap: 10px;
		margin-top: 12px;
		padding: 12px 16px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
	}

	.retention-form {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 10px;
		width: 100%;
		min-width: 0;
	}

	.retention-copy {
		display: flex;
		flex-direction: column;
		gap: 2px;
		flex: 1 1 220px;
		min-width: 0;
	}

	.retention-copy strong {
		font-size: 13px;
		color: var(--on-surface);
	}

	.retention-copy span {
		font-size: 12px;
		color: var(--muted);
	}

	.retention-controls {
		display: flex;
		align-items: center;
		gap: 8px;
		flex: 0 1 auto;
		min-width: 0;
	}

	.flash {
		border-radius: 6px;
		border: 1px solid;
		padding: 10px 12px;
		font-size: 12.5px;
		line-height: 1.5;
	}

	.flash-success {
		border-color: #bbf7d0;
		background: #f0fdf4;
		color: #166534;
	}

	.flash-error {
		border-color: #fecdd3;
		background: #fff1f2;
		color: #be123c;
	}

	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		border: 0;
	}

	.sub-text {
		font-size: 11px;
		color: var(--muted);
	}

	.col-detail {
		text-align: right;
	}

	.detail-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12px;
		margin-bottom: 12px;
	}

	.label {
		display: block;
		font-size: 11px;
		font-weight: 600;
		text-transform: uppercase;
		color: var(--muted);
		margin-bottom: 2px;
	}

	@media (max-width: 640px) {
		.filters-row {
			align-items: stretch;
		}

		.select-wrap,
		.select-wrap.compact {
			flex: 1 1 100%;
		}

		.date-filters {
			flex: 1 1 100%;
			min-width: 0;
		}

		.filters-row > .btn-primary {
			flex: 1 1 100%;
		}

		.retention-form {
			align-items: stretch;
		}

		.retention-copy,
		.retention-controls {
			flex: 1 1 100%;
		}

		.retention-controls {
			flex-wrap: wrap;
			justify-content: space-between;
		}

		.retention-controls .select-wrap.compact {
			flex: 1 1 100%;
		}

		.retention-controls > .btn-ghost {
			flex: 1 1 100%;
		}
	}

	@media (max-width: 560px) {
		.detail-grid {
			grid-template-columns: 1fr;
		}
	}
</style>
