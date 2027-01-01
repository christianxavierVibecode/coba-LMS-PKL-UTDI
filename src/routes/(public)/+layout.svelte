<script lang="ts">
	import { page } from '$app/stores';

	let { children } = $props();
	let user = $derived($page.data.user);
	let dashboardHref = $derived(
		user
			? user.role === 'ADMIN'
				? '/admin/tracks'
				: user.role === 'MENTOR'
					? '/mentor/tracks'
					: '/siswa/tracks'
			: '/login'
	);
</script>

<div class="public-shell">
	<header class="public-topbar">
		<a href="/" class="public-brand">
			<span class="brand-logo">NLC</span>
			<span class="brand-name">Nesaga Learning</span>
		</a>
		<nav class="public-nav">
			<a href="/">Beranda</a>
			<a href="/tracks">Track Pembelajaran</a>
			<a href={dashboardHref} class="portal-btn">{user ? 'Ke Portal' : 'Masuk Portal'}</a>
		</nav>
	</header>

	<main class="public-main">
		{@render children()}
	</main>

	<footer class="public-footer">
		<span>&copy; {new Date().getFullYear()} Nesaga Learning Community</span>
	</footer>
</div>

<style>
	.public-shell {
		min-height: 100vh;
		display: flex;
		flex-direction: column;
		background: #ffffff;
		color: #18181b;
		font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
	}

	.public-topbar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		padding: 12px 24px;
		background: rgba(255, 255, 255, 0.94);
		border-bottom: 1px solid #e4e4e7;
		position: sticky;
		top: 0;
		z-index: 30;
		backdrop-filter: blur(8px);
	}

	.public-brand {
		display: flex;
		align-items: center;
		gap: 10px;
		text-decoration: none;
	}

	.brand-logo {
		width: 32px;
		height: 32px;
		border-radius: 6px;
		background: #18181b;
		color: #ffffff;
		font-family: 'JetBrains Mono', monospace;
		font-weight: 600;
		font-size: 11px;
		letter-spacing: 0.02em;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.brand-name {
		font-weight: 600;
		font-size: 14px;
		letter-spacing: -0.01em;
		color: #18181b;
	}

	.public-nav {
		display: flex;
		align-items: center;
		gap: 20px;
	}

	.public-nav a {
		font-size: 13px;
		font-weight: 500;
		color: #52525b;
		text-decoration: none;
		transition: color 100ms ease-out;
	}

	.public-nav a:hover {
		color: #18181b;
	}

	.public-nav .portal-btn {
		background: #18181b;
		color: #ffffff;
		padding: 7px 14px;
		border-radius: 6px;
		font-weight: 500;
		transition: background-color 100ms ease-out;
	}

	.public-nav .portal-btn:hover {
		background: #27272a;
		color: #ffffff;
	}

	.public-main {
		flex: 1;
		width: 100%;
		max-width: 1120px;
		margin: 0 auto;
		padding: 28px 24px 48px;
		box-sizing: border-box;
	}

	.public-footer {
		border-top: 1px solid #e4e4e7;
		padding: 16px 24px;
		text-align: center;
		font-size: 12px;
		color: #71717a;
		background: #fafafa;
	}

	@media (max-width: 640px) {
		.public-topbar {
			padding: 10px 16px;
		}
		.brand-name {
			display: none;
		}
		.public-nav {
			gap: 12px;
		}
		.public-nav a {
			font-size: 12.5px;
		}
		.public-main {
			padding: 16px 16px 32px;
		}
	}
</style>
