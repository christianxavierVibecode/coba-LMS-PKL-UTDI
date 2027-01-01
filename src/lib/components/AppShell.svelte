<script lang="ts">
	import { page } from '$app/stores';
	import ConfirmModal from '$lib/components/ui/ConfirmModal.svelte';
	import type { Snippet } from 'svelte';

	interface ShellUser {
		id: string;
		email: string;
		nama: string;
		role: 'ADMIN' | 'MENTOR' | 'SISWA';
		schoolId?: string | null;
	}

	let { user, children }: { user: ShellUser; children: Snippet } = $props();

	let confirmLogout = $state(false);
	let pathname = $derived($page.url.pathname);

	let navItems = $derived.by(() => {
		if (user.role === 'ADMIN') {
			return [
				{ href: '/admin/tracks', label: 'Track Belajar', icon: 'M4 6h16M4 12h16M4 18h10' },
				{ href: '/admin/schools', label: 'Sekolah', icon: 'M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6' },
				{ href: '/admin/majors', label: 'Jurusan', icon: 'M12 3L2 8l10 5 10-5-10-5zM6 10v6l6 3 6-3v-6' },
				{ href: '/admin/users', label: 'Pengguna', icon: 'M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2M9 7a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM23 21v-2a4 4 0 0 0-3-3.87' }
			];
		}
		if (user.role === 'MENTOR') {
			return [{ href: '/mentor/tracks', label: 'Track Belajar', icon: 'M4 6h16M4 12h16M4 18h10' }];
		}
		return [{ href: '/siswa/tracks', label: 'Track Pembelajaran', icon: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 19.5V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12H6.5A2.5 2.5 0 0 0 4 19.5z' }];
	});

	const roleLabel: Record<string, string> = {
		ADMIN: 'Administrator',
		MENTOR: 'Mentor',
		SISWA: 'Siswa'
	};

	function isActive(href: string) {
		return pathname === href || pathname.startsWith(href + '/');
	}
</script>

<div class="shell">
	<aside class="sidebar">
		<a href="/" class="brand">
			<span class="brand-mark">NLC</span>
			<span class="brand-text">
				<strong>Nesaga Learning</strong>
				<small>Platform PKL</small>
			</span>
		</a>

		<nav class="nav" aria-label="Navigasi utama">
			{#each navItems as item}
				<a href={item.href} class="nav-item" class:active={isActive(item.href)}>
					<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<path d={item.icon} />
					</svg>
					<span>{item.label}</span>
				</a>
			{/each}
		</nav>

		<div class="sidebar-footer">
			<div class="user-card">
				<div class="avatar">{user.nama.slice(0, 1).toUpperCase()}</div>
				<div class="user-meta">
					<strong>{user.nama}</strong>
					<span>{roleLabel[user.role] ?? user.role}</span>
				</div>
			</div>
			<button type="button" class="logout-btn" onclick={() => (confirmLogout = true)}>
				<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
					<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
				</svg>
				Keluar
			</button>
		</div>
	</aside>

	<div class="main-wrap">
		<header class="mobile-topbar">
			<a href="/" class="brand-mark">NLC</a>
			<span class="mobile-title">Nesaga Learning</span>
			<button type="button" class="mobile-logout" onclick={() => (confirmLogout = true)} aria-label="Keluar">
				<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
					<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
				</svg>
			</button>
		</header>

		<main class="content">
			{@render children()}
		</main>

		<nav class="bottom-nav" aria-label="Navigasi bawah">
			{#each navItems as item}
				<a href={item.href} class="bottom-item" class:active={isActive(item.href)}>
					<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<path d={item.icon} />
					</svg>
					<span>{item.label}</span>
				</a>
			{/each}
		</nav>
	</div>
</div>

<ConfirmModal
	bind:open={confirmLogout}
	title="Keluar dari portal?"
	message="Sesi Anda akan diakhiri dan Anda perlu masuk kembali untuk mengakses portal."
	confirmText="Ya, Keluar"
	onconfirm={() => {
		const form = document.getElementById('logout-form') as HTMLFormElement | null;
		form?.requestSubmit();
	}}
	oncancel={() => (confirmLogout = false)}
>
	{#snippet children()}
		<form method="POST" action="/logout" id="logout-form"></form>
	{/snippet}
</ConfirmModal>

<style>
	.shell {
		display: flex;
		min-height: 100vh;
		background: var(--bg-base, #f8fafc);
	}

	.sidebar {
		width: 248px;
		flex-shrink: 0;
		background: #ffffff;
		border-right: 1px solid #e2e8f0;
		padding: 18px 14px;
		display: flex;
		flex-direction: column;
		gap: 20px;
		position: sticky;
		top: 0;
		height: 100vh;
	}

	.brand {
		display: flex;
		align-items: center;
		gap: 10px;
		text-decoration: none;
		color: inherit;
		padding: 4px 6px;
	}

	.brand-mark {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 38px;
		height: 38px;
		border-radius: 10px;
		background: linear-gradient(135deg, #4f46e5, #06b6d4);
		color: white;
		font-family: var(--font-macro, sans-serif);
		font-weight: 800;
		font-size: 12px;
		letter-spacing: 0.04em;
		flex-shrink: 0;
	}

	.brand-text {
		display: flex;
		flex-direction: column;
		line-height: 1.15;
	}

	.brand-text strong {
		font-family: var(--font-macro, sans-serif);
		font-size: 13px;
		color: #0f172a;
	}

	.brand-text small {
		font-size: 11px;
		color: #64748b;
	}

	.nav {
		display: flex;
		flex-direction: column;
		gap: 4px;
		flex: 1;
	}

	.nav-item {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 9px 10px;
		border-radius: 9px;
		color: #475569;
		text-decoration: none;
		font-size: 13px;
		font-weight: 600;
		transition: background 140ms ease, color 140ms ease;
	}

	.nav-item:hover {
		background: #f1f5f9;
		color: #0f172a;
	}

	.nav-item.active {
		background: #eef2ff;
		color: #4338ca;
	}

	.sidebar-footer {
		display: flex;
		flex-direction: column;
		gap: 10px;
		border-top: 1px solid #e2e8f0;
		padding-top: 12px;
	}

	.user-card {
		display: flex;
		align-items: center;
		gap: 9px;
		min-width: 0;
	}

	.avatar {
		width: 34px;
		height: 34px;
		border-radius: 50%;
		background: #e0e7ff;
		color: #3730a3;
		display: flex;
		align-items: center;
		justify-content: center;
		font-weight: 800;
		font-size: 13px;
		flex-shrink: 0;
	}

	.user-meta {
		display: flex;
		flex-direction: column;
		min-width: 0;
		line-height: 1.25;
	}

	.user-meta strong {
		font-size: 12.5px;
		color: #0f172a;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.user-meta span {
		font-size: 11px;
		color: #64748b;
	}

	.logout-btn,
	.mobile-logout {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 7px;
		border: 1px solid #e2e8f0;
		background: #ffffff;
		color: #b91c1c;
		font-size: 12px;
		font-weight: 700;
		padding: 8px 10px;
		border-radius: 8px;
		cursor: pointer;
	}

	.logout-btn:hover,
	.mobile-logout:hover {
		background: #fef2f2;
		border-color: #fecaca;
	}

	.main-wrap {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
	}

	.content {
		width: 100%;
		max-width: 1220px;
		margin: 0 auto;
		padding: 20px 22px 32px;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: 16px;
	}

	.mobile-topbar,
	.bottom-nav {
		display: none;
	}

	@media (max-width: 900px) {
		.sidebar {
			display: none;
		}

		.mobile-topbar {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 10px;
			background: #ffffff;
			border-bottom: 1px solid #e2e8f0;
			padding: 10px 14px;
			position: sticky;
			top: 0;
			z-index: 40;
		}

		.mobile-title {
			font-family: var(--font-macro, sans-serif);
			font-weight: 700;
			font-size: 13px;
			color: #0f172a;
		}

		.content {
			padding: 14px 12px 96px;
		}

		.bottom-nav {
			display: flex;
			position: fixed;
			left: 0;
			right: 0;
			bottom: 0;
			background: #ffffff;
			border-top: 1px solid #e2e8f0;
			padding: 6px 8px calc(6px + env(safe-area-inset-bottom, 0px));
			z-index: 50;
			justify-content: space-around;
			gap: 4px;
		}

		.bottom-item {
			display: flex;
			flex-direction: column;
			align-items: center;
			gap: 3px;
			padding: 5px 10px;
			border-radius: 8px;
			color: #64748b;
			text-decoration: none;
			font-size: 10.5px;
			font-weight: 600;
			min-width: 60px;
		}

		.bottom-item.active {
			color: #4338ca;
			background: #eef2ff;
		}
	}
</style>
