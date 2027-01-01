<script lang="ts">
	interface Props {
		title?: string;
		code: string;
		label?: string;
	}

	let { title, code, label = 'Kode' }: Props = $props();
	let copied = $state(false);
	let resetTimer: ReturnType<typeof setTimeout> | null = null;

	async function copyCode() {
		try {
			await navigator.clipboard.writeText(code);
			copied = true;
			if (resetTimer) clearTimeout(resetTimer);
			resetTimer = setTimeout(() => (copied = false), 2000);
			return;
		} catch {
			const textarea = document.createElement('textarea');
			textarea.value = code;
			textarea.style.position = 'fixed';
			textarea.style.opacity = '0';
			document.body.appendChild(textarea);
			textarea.select();
			const copiedByFallback = document.execCommand('copy');
			textarea.remove();

			if (copiedByFallback) {
				copied = true;
				if (resetTimer) clearTimeout(resetTimer);
				resetTimer = setTimeout(() => (copied = false), 2000);
			}
		}
	}
</script>

<div class="code-block">
	<div class="code-head">
		{#if title}
			<span class="code-title">{title}</span>
		{:else}
			<span class="code-title">{label}</span>
		{/if}
		<button type="button" class="copy-btn" onclick={copyCode}>
			{copied ? 'Tersalin' : 'Salin'}
		</button>
	</div>
	<pre><code>{code}</code></pre>
</div>

<style>
	.code-block {
		border: 1px solid #e4e4e7;
		border-radius: 8px;
		background: #fafafa;
		overflow: hidden;
	}

	.code-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		padding: 8px 12px;
		border-bottom: 1px solid #e4e4e7;
		background: #f4f4f5;
	}

	.code-title {
		font-family: 'JetBrains Mono', monospace;
		font-size: 11.5px;
		font-weight: 500;
		color: #52525b;
	}

	.copy-btn {
		border: 1px solid #e4e4e7;
		border-radius: 4px;
		background: #ffffff;
		color: #52525b;
		padding: 3px 9px;
		font-family: 'Inter', sans-serif;
		font-size: 11px;
		font-weight: 500;
		cursor: pointer;
		transition:
			border-color 100ms ease-out,
			color 100ms ease-out;
	}

	.copy-btn:hover {
		border-color: #d4d4d8;
		color: #18181b;
	}

	pre {
		margin: 0;
		padding: 14px 16px;
		overflow-x: auto;
		font-family: 'JetBrains Mono', monospace;
		font-size: 12px;
		line-height: 1.65;
		color: #18181b;
		font-variant-numeric: tabular-nums;
	}

	code {
		white-space: pre;
	}

	@media (max-width: 560px) {
		.code-head {
			padding: 7px 10px;
		}

		pre {
			padding: 12px;
			font-size: 11.5px;
		}
	}
</style>
