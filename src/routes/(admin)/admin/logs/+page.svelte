<script lang="ts">
	import { goto } from '$app/navigation';
	import PageHeaderCard from '$lib/components/ui/PageHeaderCard.svelte';
	import FilterBar from '$lib/components/ui/FilterBar.svelte';
	import FormDrawer from '$lib/components/ui/FormDrawer.svelte';
	import EmptyState from '$lib/components/ui/EmptyState.svelte';
	import PaginationFooter from '$lib/components/ui/PaginationFooter.svelte';

	let { data } = $props();
	let searchQuery = $state(data.filters.q);
	let actionFilter = $state(data.filters.action);
	let entityFilter = $state(data.filters.entity);
	let fromDate = $state(data.filters.from);
	let toDate = $state(data.filters.to);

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
		{ value: 'API_LOGIN_FAILED', label: 'API_LOGIN_FAILED' }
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
</script>

<svelte:head>
	<title>Log Sistem - Admin</title>
</svelte:head>

<PageHeaderCard
	title="Log Sistem"
	subtitle="Riwayat aksi pengguna. Log hanya dibaca dan tidak dapat diubah."
	breadcrumbs={[{ label: 'Admin', href: '/admin/users' }, { label: 'Log Sistem' }]}
/>

<FilterBar>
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
		<select class="field-input" bind:value={actionFilter} onchange={() => applyFilters()}>
			{#each actionOptions as option (option.value)}
				<option value={option.value}>{option.label || option.value}</option>
			{/each}
		</select>
		<div class="date-filters">
			<input class="field-input" type="date" bind:value={fromDate} aria-label="Dari tanggal" />
			<span aria-hidden="true">s.d.</span>
			<input class="field-input" type="date" bind:value={toDate} aria-label="Sampai tanggal" />
		</div>
		<button type="button" class="btn-primary" onclick={() => applyFilters()}>Terapkan</button>
	{/snippet}
</FilterBar>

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

<style>
	.date-filters {
		display: flex;
		align-items: center;
		gap: 6px;
		min-width: 0;
	}

	.date-filters .field-input {
		width: 150px;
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

	@media (max-width: 560px) {
		.detail-grid {
			grid-template-columns: 1fr;
		}
	}
</style>
