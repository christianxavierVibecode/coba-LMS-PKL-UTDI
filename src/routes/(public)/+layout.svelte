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
		background: #f8fafc;
	}

	.public-topbar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		padding: 12px 22px;
		background: rgba(255, 255, 255, 0.92);
		border-bottom: 1px solid #e2e8f0;
		position: sticky;
		top: 0;
		z-index: 30;
		backdrop-filter: blur(8px);
	}

	.public-brand {
		display: flex;
		align-items: center;
		gap: 9px;
		text-decoration: none;
	}

	.brand-logo {
		width: 36px;
		height: 36px;
		border-radius: 10px;
		background: linear-gradient(135deg, #4f46e5, #06b6d4);
		color: white;
		font-family: var(--font-macro, sans-serif);
		font-weight: 800;
		font-size: 11.5px;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.brand-name {
		font-family: var(--font-macro, sans-serif);
		font-weight: 800;
		font-size: 14px;
		color: #0f172a;
	}

	.public-nav {
		display: flex;
		align-items: center;
		gap: 14px;
	}

	.public-nav a {
		font-size: 12.5px;
		font-weight: 600;
		color: #475569;
		text-decoration: none;
	}

	.public-nav a:hover {
		color: #4338ca;
	}

	.public-nav .portal-btn {
		background: #4338ca;
		color: white;
		padding: 8px 13px;
		border-radius: 8px;
	}

	.public-nav .portal-btn:hover {
		background: #3730a3;
		color: white;
	}

	.public-main {
		flex: 1;
		width: 100%;
		max-width: 1120px;
		margin: 0 auto;
		padding: 22px 18px 40px;
		box-sizing: border-box;
	}

	.public-footer {
		border-top: 1px solid #e2e8f0;
		padding: 16px;
		text-align: center;
		font-size: 11.5px;
		color: #64748b;
		background: #ffffff;
	}

	@media (max-width: 640px) {
		.public-topbar {
			padding: 10px 12px;
		}
		.brand-name {
			display: none;
		}
		.public-nav {
			gap: 10px;
		}
		.public-nav a {
			font-size: 11.5px;
		}
		.public-main {
			padding: 14px 12px 28px;
		}
	}
</style>
