<script lang="ts">
	import TextInput from '$lib/components/ui/TextInput.svelte';
	import { enhance } from '$app/forms';

	let { form } = $props();
	let email = $state('');
	let password = $state('');
	let submitting = $state(false);

	const demoAccounts = [
		{ role: 'Admin', email: 'admin@nesaga.sch.id', password: 'password123' },
		{ role: 'Mentor', email: 'mentor@nesaga.sch.id', password: 'password123' }
	];

	function fillDemo(acc: { email: string; password: string }) {
		email = acc.email;
		password = acc.password;
	}
</script>

<svelte:head>
	<title>Masuk - Nesaga Learning</title>
</svelte:head>

<div class="login-root">
	<div class="login-card">
		<div class="login-brand">
			<span class="nlc-mark">NLC</span>
			<div>
				<strong>Nesaga Learning</strong>
				<p>Platform Track Belajar PKL Multi-Sekolah</p>
			</div>
		</div>

		<div class="login-heading">
			<h1>Selamat Datang</h1>
			<p>Masukkan email dan password akun Anda untuk masuk.</p>
		</div>

		{#if form?.error}
			<div class="alert-error" role="alert">{form.error}</div>
		{/if}

		<form
			method="POST"
			class="login-form"
			use:enhance={() => {
				submitting = true;
				return async ({ update }) => {
					await update();
					submitting = false;
				};
			}}
		>
			<TextInput
				name="email"
				label="Email"
				type="email"
				required
				bind:value={email}
				placeholder="nama@sekolah.sch.id"
			/>
			<TextInput
				name="password"
				label="Password"
				type="password"
				required
				bind:value={password}
				placeholder="Masukkan password"
			/>
			<div class="demo-shortcuts" aria-label="Akun demo">
				<span class="demo-label">Akun Demo</span>
				<div class="demo-list">
					{#each demoAccounts as acc (acc.email)}
						<button
							type="button"
							class="demo-card-btn"
							onclick={() => fillDemo(acc)}
							disabled={submitting}
						>
							<span class="demo-role">{acc.role}</span>
							<span class="demo-email">{acc.email}</span>
						</button>
					{/each}
				</div>
			</div>
			<button type="submit" class="login-btn" disabled={submitting}>
				{submitting ? 'Memproses...' : 'Masuk'}
			</button>
		</form>

		<div class="login-links">
			<a href="/" class="back-link">&larr; Kembali ke beranda</a>
			<a href="/docs/api" class="back-link docs-link">Dokumentasi API &rarr;</a>
		</div>
	</div>
</div>

<style>
	.login-root {
		min-height: 100vh;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 24px;
		background: #fafafa;
		color: #18181b;
		font-family:
			'Inter',
			-apple-system,
			BlinkMacSystemFont,
			sans-serif;
		box-sizing: border-box;
	}

	.login-card {
		width: 100%;
		max-width: 400px;
		background: #ffffff;
		border: 1px solid #e4e4e7;
		border-radius: 8px;
		padding: 28px 24px;
		display: flex;
		flex-direction: column;
		gap: 20px;
		box-sizing: border-box;
	}

	.login-brand {
		display: flex;
		align-items: center;
		gap: 12px;
	}

	.nlc-mark {
		width: 38px;
		height: 38px;
		border-radius: 6px;
		background: #18181b;
		color: #ffffff;
		font-family: 'JetBrains Mono', monospace;
		font-weight: 600;
		font-size: 12px;
		letter-spacing: 0.02em;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}

	.login-brand strong {
		display: block;
		font-size: 14px;
		font-weight: 600;
		letter-spacing: -0.01em;
		color: #18181b;
	}

	.login-brand p {
		font-size: 12px;
		color: #71717a;
		margin: 2px 0 0 0;
	}

	.login-heading h1 {
		font-size: 20px;
		font-weight: 600;
		color: #18181b;
		letter-spacing: -0.02em;
		margin: 0;
	}

	.login-heading p {
		font-size: 13px;
		color: #52525b;
		margin: 4px 0 0 0;
		line-height: 1.5;
	}

	.alert-error {
		background: #fff1f2;
		color: #be123c;
		border: 1px solid #fecdd3;
		border-radius: 6px;
		padding: 10px 12px;
		font-size: 13px;
		line-height: 1.45;
	}

	.login-form {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}

	.demo-shortcuts {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}

	.demo-label {
		font-size: 11.5px;
		font-weight: 500;
		color: #71717a;
	}

	.demo-list {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 8px;
	}

	.demo-card-btn {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 2px;
		width: 100%;
		min-width: 0;
		padding: 8px 10px;
		background: #fafafa;
		border: 1px solid #e4e4e7;
		border-radius: 6px;
		cursor: pointer;
		text-align: left;
		transition:
			border-color 100ms ease-out,
			background-color 100ms ease-out;
	}

	.demo-card-btn:hover:not(:disabled) {
		border-color: #d4d4d8;
		background: #f4f4f5;
	}

	.demo-card-btn:disabled {
		opacity: 0.6;
		cursor: not-allowed;
	}

	.demo-role {
		font-size: 12px;
		font-weight: 600;
		color: #18181b;
	}

	.demo-email {
		font-family: 'JetBrains Mono', monospace;
		font-size: 10.5px;
		color: #52525b;
		width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.login-btn {
		margin-top: 4px;
		padding: 10px 16px;
		border-radius: 6px;
		border: none;
		background: #18181b;
		color: #ffffff;
		cursor: pointer;
		font-weight: 500;
		font-size: 13px;
		transition: background-color 100ms ease-out;
	}

	.login-btn:hover:not(:disabled) {
		background: #27272a;
	}

	.login-btn:disabled {
		opacity: 0.6;
		cursor: not-allowed;
	}

	.back-link {
		font-size: 12.5px;
		font-weight: 500;
		color: #71717a;
		text-decoration: none;
		align-self: flex-start;
		transition: color 100ms ease-out;
	}

	.login-links {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 14px;
	}

	.docs-link {
		color: #18181b;
		font-weight: 500;
	}

	.back-link:hover {
		color: #18181b;
	}
</style>
