<script lang="ts">
	import TextInput from '$lib/components/ui/TextInput.svelte';
	import { enhance } from '$app/forms';

	let { form } = $props();
	let email = $state('');
	let password = $state('');
	let submitting = $state(false);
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
			<button type="submit" class="btn-primary-gradient login-btn" disabled={submitting}>
				{submitting ? 'Memproses...' : 'Masuk'}
			</button>
		</form>

		<a href="/" class="back-link">&larr; Kembali ke beranda</a>
	</div>
</div>

<style>
	.login-root {
		min-height: 100vh;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 20px;
		background:
			radial-gradient(circle at 15% 20%, rgba(79, 70, 229, 0.16), transparent 40%),
			radial-gradient(circle at 85% 80%, rgba(6, 182, 212, 0.14), transparent 42%),
			#f8fafc;
		box-sizing: border-box;
	}

	.login-card {
		width: 100%;
		max-width: 420px;
		background: #ffffff;
		border: 1px solid #e2e8f0;
		border-radius: 18px;
		padding: 26px 24px;
		box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
		display: flex;
		flex-direction: column;
		gap: 18px;
		box-sizing: border-box;
	}

	.login-brand {
		display: flex;
		align-items: center;
		gap: 11px;
	}

	.nlc-mark {
		width: 42px;
		height: 42px;
		border-radius: 12px;
		background: linear-gradient(135deg, #4f46e5, #06b6d4);
		color: white;
		font-family: var(--font-macro, sans-serif);
		font-weight: 800;
		font-size: 13px;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}

	.login-brand strong {
		display: block;
		font-family: var(--font-macro, sans-serif);
		font-size: 15px;
		color: #0f172a;
	}

	.login-brand p {
		font-size: 11.5px;
		color: #64748b;
	}

	.login-heading h1 {
		font-family: var(--font-macro, sans-serif);
		font-size: 22px;
		color: #0f172a;
		letter-spacing: -0.02em;
	}

	.login-heading p {
		font-size: 13px;
		color: #64748b;
		margin-top: 3px;
	}

	.login-form {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}

	.login-btn {
		margin-top: 4px;
		padding: 11px 16px;
		border-radius: 10px;
		border: none;
		cursor: pointer;
		font-weight: 700;
		font-size: 13px;
	}

	.login-btn:disabled {
		opacity: 0.65;
		cursor: wait;
	}

	.back-link {
		font-size: 12px;
		color: #64748b;
		text-decoration: none;
		text-align: center;
	}

	.back-link:hover {
		color: #4338ca;
	}
</style>
