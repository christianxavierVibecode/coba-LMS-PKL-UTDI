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
		const profileIcon = 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z';
		if (user.role === 'ADMIN') {
			return [
				{ href: '/admin/tracks', label: 'Track Belajar', icon: 'M4 6h16M4 12h16M4 18h10' },
				{ href: '/admin/schools', label: 'Sekolah', icon: 'M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6' },
				{ href: '/admin/majors', label: 'Jurusan', icon: 'M12 3L2 8l10 5 10-5-10-5zM6 10v6l6 3 6-3v-6' },
				{ href: '/admin/users', label: 'Pengguna', icon: 'M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2M9 7a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM23 21v-2a4 4 0 0 0-3-3.87' },
				{ href: '/admin/profile', label: 'Profil Saya', icon: profileIcon }
			];
		}
		if (user.role === 'MENTOR') {
			return [
				{ href: '/mentor/tracks', label: 'Track Belajar', icon: 'M4 6h16M4 12h16M4 18h10' },
				{ href: '/mentor/profile', label: 'Profil Saya', icon: profileIcon }
			];
		}
		return [
			{ href: '/siswa/tracks', label: 'Track Pembelajaran', icon: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 19.5V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12H6.5A2.5 2.5 0 0 0 4 19.5z' },
			{ href: '/siswa/profile', label: 'Profil Saya', icon: profileIcon }
		];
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
			<span class="brand-mark" aria-hidden="true">N</span>
			<span class="brand-text">
				<strong>Nesaga Learning</strong>
				<small>Platform PKL</small>
			</span>
		</a>

		<div class="nav-group">
			<span class="nav-label">Menu</span>
			<nav class="nav" aria-label="Navigasi utama">
				{#each navItems as item}
					<a href={item.href} class="nav-item" class:active={isActive(item.href)} aria-current={isActive(item.href) ? 'page' : undefined}>
						<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<path d={item.icon} />
						</svg>
						<span>{item.label}</span>
					</a>
				{/each}
			</nav>
		</div>

		<div class="sidebar-footer">
			<div class="user-card">
				<div class="avatar" aria-hidden="true">{user.nama.slice(0, 1).toUpperCase()}</div>
				<div class="user-meta">
					<strong>{user.nama}</strong>
					<span class="role-label">{roleLabel[user.role] ?? user.role}</span>
				</div>
			</div>
			<button type="button" class="logout-btn" onclick={() => (confirmLogout = true)}>
				<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
					<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
				</svg>
				Keluar
			</button>
		</div>
	</aside>

	<div class="main-wrap">
		<header class="mobile-topbar">
			<div class="mobile-brand">
				<span class="brand-mark brand-mark--sm" aria-hidden="true">N</span>
				<span class="mobile-title">Nesaga Learning</span>
			</div>
			<button type="button" class="mobile-logout" onclick={() => (confirmLogout = true)} aria-label="Keluar">
				<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
					<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
				</svg>
			</button>
		</header>

		<main class="content">
			{@render children()}
		</main>

		<nav class="bottom-nav" aria-label="Navigasi bawah">
			{#each navItems as item}
				<a href={item.href} class="bottom-item" class:active={isActive(item.href)} aria-current={isActive(item.href) ? 'page' : undefined}>
					<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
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
	confirmText="Keluar"
	oncancel={() => (confirmLogout = false)}
	onconfirm={() => {
		const form = document.getElementById('logout-form') as HTMLFormElement | null;
		form?.requestSubmit();
	}}
>
	{#snippet children()}
		<form method="POST" action="/logout" id="logout-form"></form>
	{/snippet}
</ConfirmModal>

<style>
	.shell {
		display: flex;
		min-height: 100vh;
		background: var(--surface);
	}

	.sidebar {
		width: 240px;
		flex-shrink: 0;
		background: var(--surface-sidebar);
		border-right: 1px solid var(--border);
		padding: 16px 12px;
		display: flex;
		flex-direction: column;
		gap: 24px;
		position: sticky;
		top: 0;
		height: 100vh;
		box-sizing: border-box;
	}

	.brand {
		display: flex;
		align-items: center;
		gap: 10px;
		text-decoration: none;
		color: inherit;
		padding: 4px 6px 0;
	}

	.brand-mark {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 28px;
		height: 28px;
		border-radius: 6px;
		background: var(--primary);
		color: var(--on-primary);
		font-family: var(--font-body);
		font-weight: 600;
		font-size: 13px;
		flex-shrink: 0;
	}

	.brand-mark--sm {
		width: 24px;
		height: 24px;
		font-size: 12px;
	}

	.brand-text {
		display: flex;
		flex-direction: column;
		line-height: 1.2;
		gap: 1px;
	}

	.brand-text strong {
		font-family: var(--font-body);
		font-size: 13px;
		font-weight: 600;
		color: var(--on-surface);
	}

	.brand-text small {
		font-size: 12px;
		color: var(--muted);
	}

	.nav-group {
		display: flex;
		flex-direction: column;
		gap: 8px;
		flex: 1;
	}

	.nav-label {
		font-family: var(--font-body);
		font-size: 11px;
		font-weight: 600;
		letter-spacing: 0.4px;
		text-transform: uppercase;
		color: var(--muted);
		padding: 0 8px;
	}

	.nav {
		display: flex;
		flex-direction: column;
		gap: 2px;
		flex: 1;
	}

	.nav-item {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 8px 10px;
		border-radius: 6px;
		color: var(--on-surface-subtle);
		text-decoration: none;
		font-family: var(--font-body);
		font-size: 13px;
		font-weight: 500;
		line-height: 18px;
		transition: background-color var(--motion-state), color var(--motion-state);
	}

	.nav-item:hover {
		background: var(--surface-subtle);
		color: var(--on-surface);
	}

	.nav-item.active {
		background: var(--surface-subtle);
		color: var(--on-surface);
		font-weight: 600;
	}

	.sidebar-footer {
		display: flex;
		flex-direction: column;
		gap: 8px;
		border-top: 1px solid var(--border);
		padding-top: 12px;
	}

	.user-card {
		display: flex;
		align-items: center;
		gap: 8px;
		min-width: 0;
		padding: 0 2px;
	}

	.avatar {
		width: 28px;
		height: 28px;
		border-radius: 6px;
		background: var(--surface-subtle);
		color: var(--on-surface);
		display: flex;
		align-items: center;
		justify-content: center;
		font-family: var(--font-body);
		font-weight: 600;
		font-size: 12px;
		flex-shrink: 0;
	}

	.user-meta {
		display: flex;
		flex-direction: column;
		min-width: 0;
		gap: 1px;
		line-height: 1.25;
	}

	.user-meta strong {
		font-family: var(--font-body);
		font-size: 12px;
		font-weight: 600;
		color: var(--on-surface);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.role-label {
		font-family: var(--font-body);
		font-size: 11px;
		font-weight: 600;
		letter-spacing: 0.4px;
		text-transform: uppercase;
		color: var(--muted);
	}

	.logout-btn,
	.mobile-logout {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 6px;
		border: 1px solid var(--border);
		background: var(--surface);
		color: var(--on-surface-subtle);
		font-family: var(--font-body);
		font-size: 12px;
		font-weight: 500;
		line-height: 16px;
		padding: 7px 10px;
		border-radius: 6px;
		cursor: pointer;
		transition: background-color var(--motion-state), border-color var(--motion-state), color var(--motion-state);
	}

	.logout-btn:hover,
	.mobile-logout:hover {
		background: var(--surface-subtle);
		border-color: var(--border-hover);
		color: var(--on-surface);
	}

	.main-wrap {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		background: var(--surface);
	}

	.content {
		width: 100%;
		max-width: 1200px;
		margin: 0 auto;
		padding: 24px 32px 48px;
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
			background: var(--surface);
			border-bottom: 1px solid var(--border);
			padding: 10px 16px;
			position: sticky;
			top: 0;
			z-index: 40;
		}

		.mobile-brand {
			display: flex;
			align-items: center;
			gap: 8px;
		}

		.mobile-title {
			font-family: var(--font-body);
			font-weight: 600;
			font-size: 13px;
			color: var(--on-surface);
		}

		.mobile-logout {
			padding: 7px;
		}

		.content {
			padding: 16px 16px calc(100px + env(safe-area-inset-bottom, 0px));
		}

		.bottom-nav {
			display: flex;
			position: fixed;
			left: 0;
			right: 0;
			bottom: 0;
			background: var(--surface);
			border-top: 1px solid var(--border);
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
			padding: 6px 10px;
			border-radius: 6px;
			color: var(--muted);
			text-decoration: none;
			font-family: var(--font-body);
			font-size: 11px;
			font-weight: 500;
			min-width: 60px;
			transition: color var(--motion-state), background-color var(--motion-state);
		}

		.bottom-item.active {
			color: var(--on-surface);
			background: var(--surface-subtle);
			font-weight: 600;
		}
	}
</style>
