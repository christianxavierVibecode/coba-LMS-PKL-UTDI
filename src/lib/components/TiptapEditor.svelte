<script lang="ts">
	import { onMount, onDestroy, tick } from 'svelte';
	import { browser } from '$app/environment';
	import { Editor } from '@tiptap/core';
	import StarterKit from '@tiptap/starter-kit';
	import Link from '@tiptap/extension-link';
	import { ResizableImage } from '$lib/tiptap/ResizableImage';

	import { CustomCodeBlock } from '$lib/tiptap/CustomCodeBlock';
	import {
		sanitizeFilename,
		isAllowedAttachmentExtension,
		sanitizeUrl,
		formatFileSize
	} from '$lib/utils/sanitizer';
	import { toast } from '$lib/stores/toast';

	let {
		value = $bindable(''),
		placeholder = 'Ketik materi pembelajaran, penjelasan konsep, atau snippet kode...',
		disabled = false,
		saveStatus = 'saved',
		lastSavedAt = null,
		onchange
	}: {
		value?: string;
		placeholder?: string;
		disabled?: boolean;
		saveStatus?: 'saved' | 'unsaved' | 'saving' | 'error';
		lastSavedAt?: Date | null;
		onchange?: (html: string) => void;
	} = $props();

	let element = $state<HTMLDivElement | null>(null);
	let editor = $state<Editor | null>(null);
	let editorRoot = $state<HTMLDivElement | null>(null);

	// ── Main toolbar active states ──
	let isBold = $state(false);
	let isItalic = $state(false);
	let isCode = $state(false);
	let isCodeBlock = $state(false);
	let isHeading1 = $state(false);
	let isHeading2 = $state(false);
	let isHeading3 = $state(false);
	let isBulletList = $state(false);
	let isOrderedList = $state(false);
	let isBlockquote = $state(false);
	let isImage = $state(false);
	let isLink = $state(false);
	let canUndo = $state(false);
	let canRedo = $state(false);

	// ── Link Floating Box State ──
	let showLinkBox = $state(false);
	let linkUrl = $state('');
	let linkText = $state('');
	let linkBoxX = $state(0);
	let linkBoxY = $state(0);
	let linkBoxInputEl = $state<HTMLInputElement | null>(null);

	// ── Stats ──
	let charCount = $state(0);
	let wordCount = $state(0);

	// ── Image INSERT dialog ──
	let showInsertDialog = $state(false);
	let insertUrl = $state('');
	let insertAlt = $state('');
	let insertInputEl = $state<HTMLInputElement | null>(null);

	// ── Image EDIT dialog ──
	let showEditDialog = $state(false);
	let editUrl = $state('');
	let editAlt = $state('');
	let editInputEl = $state<HTMLInputElement | null>(null);

	// ── Floating image toolbar ──
	// position: fixed → viewport coords
	let imgToolbarVisible = $state(false);
	let imgToolbarX = $state(0);
	let imgToolbarY = $state(0);
	let activeImageAlign = $state<'left' | 'center' | 'right' | 'full'>('center');

	// ── Text selection bubble menu ──
	// position: fixed → viewport coords → never overlaps selected text
	let bubbleVisible = $state(false);
	let bubbleX = $state(0);
	let bubbleY = $state(0);

	function syncActiveStates() {
		if (!editor) return;
		isBold = editor.isActive('bold');
		isItalic = editor.isActive('italic');
		isCode = editor.isActive('code');
		isCodeBlock = editor.isActive('codeBlock');
		isHeading1 = editor.isActive('heading', { level: 1 });
		isHeading2 = editor.isActive('heading', { level: 2 });
		isHeading3 = editor.isActive('heading', { level: 3 });
		isBulletList = editor.isActive('bulletList');
		isOrderedList = editor.isActive('orderedList');
		isBlockquote = editor.isActive('blockquote');
		isImage = editor.isActive('resizableImage');
		isLink = editor.isActive('link');
		canUndo = editor.can().undo();
		canRedo = editor.can().redo();

		if (isImage) {
			const attrs = editor.getAttributes('resizableImage');
			activeImageAlign = attrs.alignment || 'center';
		}

		const text = editor.getText();
		charCount = text.length;
		wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
	}

	// ── Position bubble menu using VIEWPORT (fixed) coords ──
	// The menu appears ABOVE the selection, not on it.
	function positionBubble() {
		const sel = window.getSelection();
		if (!sel || sel.rangeCount === 0 || sel.isCollapsed) {
			bubbleVisible = false;
			return;
		}
		const range = sel.getRangeAt(0);
		const selRect = range.getBoundingClientRect();

		if (selRect.width === 0 && selRect.height === 0) {
			bubbleVisible = false;
			return;
		}

		// Center on selection, place ABOVE with 12px gap so caret doesn't touch text
		bubbleX = selRect.left + selRect.width / 2;
		bubbleY = selRect.top - 12; // 12px above selection top
		bubbleVisible = true;
	}

	// ── Position image toolbar using VIEWPORT (fixed) coords ──
	function positionImageToolbar() {
		if (!editor || !editorRoot) return;
		const selected = editorRoot.querySelector('.ProseMirror-selectednode') as HTMLElement | null;
		if (!selected) {
			imgToolbarVisible = false;
			return;
		}
		const rect = selected.getBoundingClientRect();
		// Center on image, sit above it with 12px gap
		imgToolbarX = rect.left + rect.width / 2;
		imgToolbarY = rect.top - 12;
		imgToolbarVisible = true;
	}

	let blurTimer: ReturnType<typeof setTimeout> | null = null;

	onMount(() => {
		if (!browser || !element) return;

		editor = new Editor({
			element,
			extensions: [
				StarterKit.configure({ code: false, codeBlock: false }),
				CustomCodeBlock,
				ResizableImage,
				Link.configure({
					openOnClick: false,
					autolink: true,
					defaultProtocol: 'https',
					HTMLAttributes: {
						target: '_blank',
						rel: 'noopener noreferrer',
						class: 'tiptap-link'
					}
				})
			],
			content: value,
			editable: !disabled,
			onUpdate: ({ editor: ed }) => {
				const html = ed.getHTML();
				value = html;
				onchange?.(html);
				syncActiveStates();
			},
			onSelectionUpdate: () => {
				syncActiveStates();
				tick().then(() => {
					// Image toolbar is shown ONLY on click (see click handler below)
					// Bubble menu shown on text selection
					if (!isImage) {
						imgToolbarVisible = false;
						positionBubble();
					} else {
						// User may have selected image via keyboard — hide bubble
						bubbleVisible = false;
					}
				});
			},
			onTransaction: () => {
				syncActiveStates();
			},
			onFocus: () => {
				if (blurTimer) {
					clearTimeout(blurTimer);
					blurTimer = null;
				}
			},
			onBlur: () => {
				blurTimer = setTimeout(() => {
					bubbleVisible = false;
					imgToolbarVisible = false;
				}, 200);
			}
		});

		syncActiveStates();

		// ── Image click handler: show toolbar ONLY on left click on image ──
		const onEditorClick = (e: MouseEvent) => {
			if (e.button !== 0) return; // left click only
			const target = e.target as HTMLElement;
			if (target.closest('.tiptap-image-wrapper') || target.closest('.tiptap-image-figure')) {
				bubbleVisible = false;
				// small tick so ProseMirror has processed the click selection
				tick().then(positionImageToolbar);
			} else {
				imgToolbarVisible = false;
			}
		};
		element.addEventListener('click', onEditorClick);

		// ── Outside click closes floating menus & link popover ──
		const onOutside = (e: MouseEvent) => {
			const t = e.target as HTMLElement;
			if (!t.closest('.editor-float-menu') && !t.closest('.tiptap-image-wrapper')) {
				imgToolbarVisible = false;
			}
			if (!t.closest('.editor-float-menu') && !t.closest('.editor-content')) {
				bubbleVisible = false;
			}
			if (
				showLinkBox &&
				!t.closest('.link-floating-box') &&
				!t.closest('.tb-btn') &&
				!t.closest('.float-btn')
			) {
				closeLinkBox();
			}
		};
		document.addEventListener('mousedown', onOutside);

		// ── Re-position on scroll so fixed menus stay aligned ──
		const onScroll = () => {
			if (imgToolbarVisible) positionImageToolbar();
			if (bubbleVisible) positionBubble();
		};
		window.addEventListener('scroll', onScroll, true);

		return () => {
			element?.removeEventListener('click', onEditorClick);
			document.removeEventListener('mousedown', onOutside);
			window.removeEventListener('scroll', onScroll, true);
		};
	});

	onDestroy(() => {
		editor?.destroy();
		if (blurTimer) clearTimeout(blurTimer);
	});

	$effect(() => {
		if (editor && value !== editor.getHTML()) {
			editor.commands.setContent(value);
		}
	});

	$effect(() => {
		if (editor) editor.setEditable(!disabled);
	});

	// ── Image alignment & delete ──
	function setImageAlignment(align: 'left' | 'center' | 'right' | 'full') {
		editor?.chain().focus().updateImageAlignment(align).run();
		activeImageAlign = align;
		tick().then(positionImageToolbar);
	}
	function deleteImage() {
		editor?.chain().focus().deleteSelection().run();
		imgToolbarVisible = false;
	}

	// ── Open edit dialog for selected image ──
	function openEditDialog() {
		if (!editor) return;
		const attrs = editor.getAttributes('resizableImage');
		editUrl = attrs.src || '';
		editAlt = attrs.alt || '';
		showEditDialog = true;
		imgToolbarVisible = false;
		setTimeout(() => editInputEl?.focus(), 50);
	}
	function closeEditDialog() {
		showEditDialog = false;
		editUrl = '';
		editAlt = '';
	}
	function applyEditImage() {
		const url = editUrl.trim();
		if (!url || !editor) return;
		editor.chain().focus().updateAttributes('resizableImage', { src: url, alt: editAlt }).run();
		closeEditDialog();
	}

	// ── Link Floating Box Handlers ──
	function openLinkBox() {
		if (!editor) return;
		const { from, to } = editor.state.selection;
		const selectedText = editor.state.doc.textBetween(from, to, ' ');
		const isCurrentlyLink = editor.isActive('link');

		if (isCurrentlyLink) {
			const attrs = editor.getAttributes('link');
			linkUrl = attrs.href || '';
		} else {
			linkUrl = '';
		}

		linkText = selectedText || '';

		const sel = window.getSelection();
		if (sel && sel.rangeCount > 0) {
			const range = sel.getRangeAt(0);
			const rect = range.getBoundingClientRect();
			if (rect.width > 0 || rect.height > 0) {
				linkBoxX = Math.max(
					16,
					Math.min(window.innerWidth - 380, rect.left + rect.width / 2 - 180)
				);
				linkBoxY = Math.min(window.innerHeight - 220, rect.bottom + 8);
			} else if (editorRoot) {
				const rootRect = editorRoot.getBoundingClientRect();
				linkBoxX = Math.max(16, Math.min(window.innerWidth - 380, rootRect.left + 40));
				linkBoxY = Math.min(window.innerHeight - 220, rootRect.top + 60);
			}
		} else {
			linkBoxX = Math.max(16, window.innerWidth / 2 - 180);
			linkBoxY = 160;
		}

		showLinkBox = true;
		setTimeout(() => linkBoxInputEl?.focus(), 50);
	}

	function closeLinkBox() {
		showLinkBox = false;
		linkUrl = '';
		linkText = '';
	}

	function applyLinkFromBox() {
		if (!editor) return;
		let url = linkUrl.trim();

		if (!url) {
			editor.chain().focus().extendMarkRange('link').unsetLink().run();
			closeLinkBox();
			return;
		}

		if (!/^https?:\/\//i.test(url) && !/^mailto:/i.test(url) && !/^\//.test(url)) {
			url = 'https://' + url;
		}

		const sanitized = sanitizeUrl(url);
		if (!sanitized) {
			toast.error('URL link tidak valid');
			return;
		}

		const { from, to } = editor.state.selection;
		if (from === to && linkText.trim()) {
			editor
				.chain()
				.focus()
				.insertContent(
					`<a href="${sanitized}" target="_blank" rel="noopener noreferrer">${linkText.trim()}</a>`
				)
				.run();
		} else {
			editor.chain().focus().extendMarkRange('link').setLink({ href: sanitized }).run();
		}

		closeLinkBox();
	}

	function removeLinkFromBox() {
		if (!editor) return;
		editor.chain().focus().extendMarkRange('link').unsetLink().run();
		closeLinkBox();
	}

	// ── Image INSERT dialog ──
	function openInsertDialog() {
		insertUrl = '';
		insertAlt = '';
		showInsertDialog = true;
		setTimeout(() => insertInputEl?.focus(), 50);
	}
	function closeInsertDialog() {
		showInsertDialog = false;
		insertUrl = '';
		insertAlt = '';
	}
	function insertImage() {
		const url = insertUrl.trim();
		if (!url || !editor) return;
		editor
			.chain()
			.focus()
			.setResizableImage({ src: url, alt: insertAlt, alignment: 'center' })
			.run();
		closeInsertDialog();
	}
	function handleFileUpload(e: Event) {
		const file = (e.target as HTMLInputElement).files?.[0];
		if (!file) return;
		const reader = new FileReader();
		reader.onload = (ev) => {
			insertUrl = ev.target?.result as string;
		};
		reader.readAsDataURL(file);
	}

	// ── File ATTACHMENT Dialog State ──
	let showAttachmentDialog = $state(false);
	let attachmentUrl = $state('');
	let attachmentName = $state('');
	let attachmentSize = $state(0);
	let isUploadingAttachment = $state(false);
	let attachmentError = $state('');

	function openAttachmentDialog() {
		attachmentUrl = '';
		attachmentName = '';
		attachmentSize = 0;
		attachmentError = '';
		showAttachmentDialog = true;
	}

	function closeAttachmentDialog() {
		showAttachmentDialog = false;
		attachmentUrl = '';
		attachmentName = '';
		attachmentSize = 0;
		attachmentError = '';
		isUploadingAttachment = false;
	}

	async function handleAttachmentFileUpload(e: Event) {
		const file = (e.target as HTMLInputElement).files?.[0];
		if (!file) return;

		attachmentError = '';
		if (!isAllowedAttachmentExtension(file.name)) {
			attachmentError = 'Ekstensi file tidak diizinkan untuk lampiran demi alasan keamanan.';
			return;
		}

		if (file.size > 20 * 1024 * 1024) {
			attachmentError = 'Ukuran file lampiran tidak boleh melebihi 20MB.';
			return;
		}

		isUploadingAttachment = true;
		try {
			const formData = new FormData();
			formData.append('file', file);
			formData.append('folder', 'materials');

			const res = await fetch('/api/storage/upload', {
				method: 'POST',
				body: formData
			});

			const data = await res.json();
			if (!res.ok || data.error) {
				attachmentError = data.error || 'Gagal mengunggah file lampiran.';
				isUploadingAttachment = false;
				return;
			}

			attachmentUrl = data.url;
			attachmentName = sanitizeFilename(file.name);
			attachmentSize = file.size;
			isUploadingAttachment = false;
		} catch (err: any) {
			console.error('Attachment upload failed:', err);
			attachmentError = 'Terjadi kesalahan jaringan saat mengunggah file.';
			isUploadingAttachment = false;
		}
	}

	function insertAttachment() {
		const url = sanitizeUrl(attachmentUrl);
		const name = sanitizeFilename(attachmentName || 'Lampiran_Materi');
		if (!url || !editor) return;

		const sizeText = formatFileSize(attachmentSize);

		const attachmentHtml = ` <a href="${url}" download="${name}" target="_blank" rel="noopener noreferrer" class="tiptap-attachment-btn"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg><span>${name} (${sizeText})</span></a> `;

		editor.chain().focus().insertContent(attachmentHtml).run();
		toast.success('Lampiran file berhasil disisipkan');
		closeAttachmentDialog();
	}
</script>

<!-- ══════════════ FLOATING LINK POPOVER BOX (Balanced & Clean) ══════════════ -->
{#if showLinkBox}
	<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
	<div
		class="link-floating-box"
		style="left: {linkBoxX}px; top: {linkBoxY}px;"
		onkeydown={(e) => {
			if (e.key === 'Enter') applyLinkFromBox();
			if (e.key === 'Escape') closeLinkBox();
		}}
	>
		<!-- Form Container with Generous Space / Inset Padding -->
		<div class="space-y-3 p-4">
			<!-- URL Field -->
			<div class="space-y-1">
				<label for="popover-url-input" class="block text-xs font-medium text-zinc-700"
					>URL tautan <span class="text-rose-600">*</span></label
				>
				<div class="relative flex items-center">
					<span class="pointer-events-none absolute left-3 z-10 text-slate-400">
						<svg
							width="14"
							height="14"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2.5"
							><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path
								d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"
							/></svg
						>
					</span>
					<input
						id="popover-url-input"
						type="url"
						class="link-box-input"
						bind:this={linkBoxInputEl}
						bind:value={linkUrl}
						placeholder="https://contoh-website.com"
						required
					/>
				</div>
			</div>

			<!-- Teks Tautan Field -->
			<div class="space-y-1">
				<label for="popover-text-input" class="block text-xs font-medium text-zinc-700"
					>Teks tautan <span class="font-normal text-zinc-500">(opsional)</span></label
				>
				<input
					id="popover-text-input"
					type="text"
					class="link-box-input-sub"
					bind:value={linkText}
					placeholder="Teks yang akan ditampilkan"
				/>
			</div>

			<!-- Bottom Actions Row -->
			<div class="flex items-center justify-between pt-1">
				{#if isLink}
					<div class="flex items-center gap-2">
						<button
							type="button"
							class="rounded-md px-2.5 py-1 text-xs font-bold text-rose-600 transition-colors hover:bg-rose-50"
							onclick={removeLinkFromBox}
						>
							Hapus
						</button>
						{#if linkUrl.trim()}
							<a
								href={linkUrl}
								target="_blank"
								rel="noopener noreferrer"
								class="flex items-center gap-1 text-xs font-medium text-zinc-900 hover:underline"
							>
								<svg
									width="11"
									height="11"
									viewBox="0 0 24 24"
									fill="none"
									stroke="currentColor"
									stroke-width="2.5"
									><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /><polyline
										points="15 3 21 3 21 9"
									/><line x1="10" y1="14" x2="21" y2="3" /></svg
								>
								Buka
							</a>
						{/if}
					</div>
				{:else}
					<div></div>
				{/if}

				<div class="flex items-center gap-2">
					<button
						type="button"
						class="rounded-md px-3 py-1.5 text-xs font-bold text-slate-500 transition-colors hover:bg-slate-100"
						onclick={closeLinkBox}
					>
						Batal
					</button>
					<button
						type="button"
						class="link-box-btn-apply"
						onclick={applyLinkFromBox}
						disabled={!linkUrl.trim()}
					>
						Terapkan
					</button>
				</div>
			</div>
		</div>
	</div>
{/if}

<!-- ══════════════ INSERT DIALOG ══════════════ -->
{#if showInsertDialog}
	<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
	<div
		class="dialog-backdrop"
		onclick={closeInsertDialog}
		role="dialog"
		aria-modal="true"
		aria-label="Insert Image"
	>
		<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
		<div
			class="dialog-panel"
			onclick={(e) => e.stopPropagation()}
			onkeydown={(e) => {
				if (e.key === 'Enter') insertImage();
				if (e.key === 'Escape') closeInsertDialog();
			}}
		>
			<div class="dialog-header">
				<div class="dialog-title">
					<svg
						width="15"
						height="15"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						><rect x="3" y="3" width="18" height="18" rx="2" /><circle
							cx="8.5"
							cy="8.5"
							r="1.5"
						/><polyline points="21 15 16 10 5 21" /></svg
					>
					Sisipkan Gambar
				</div>
				<button type="button" class="dialog-close" onclick={closeInsertDialog} aria-label="Tutup">
					<svg
						width="14"
						height="14"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2.5"
						><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg
					>
				</button>
			</div>
			<div class="dialog-body">
				<div class="form-field">
					<label for="ins-url" class="form-label">URL Gambar</label>
					<input
						id="ins-url"
						bind:this={insertInputEl}
						type="url"
						bind:value={insertUrl}
						placeholder="https://example.com/image.png"
						class="form-input"
					/>
				</div>
				<div class="or-row">
					<span class="or-line"></span><span class="or-text">atau unggah file</span><span
						class="or-line"
					></span>
				</div>
				<div class="upload-zone">
					<label for="ins-file" class="upload-label">
						<svg
							width="16"
							height="16"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline
								points="17 8 12 3 7 8"
							/><line x1="12" y1="3" x2="12" y2="15" /></svg
						>
						Pilih dari Komputer
					</label>
					<input
						id="ins-file"
						type="file"
						accept="image/*"
						class="sr-only"
						onchange={handleFileUpload}
					/>
				</div>
				{#if insertUrl}
					<div class="img-preview">
						<img src={insertUrl} alt={insertAlt || 'preview'} class="img-preview__thumb" />
					</div>
				{/if}
				<div class="form-field">
					<label for="ins-alt" class="form-label"
						>Teks Alt <span class="form-optional">opsional</span></label
					>
					<input
						id="ins-alt"
						type="text"
						bind:value={insertAlt}
						placeholder="Deskripsi gambar..."
						class="form-input"
					/>
				</div>
			</div>
			<div class="dialog-footer">
				<button type="button" class="btn-ghost-sm" onclick={closeInsertDialog}>Batal</button>
				<button
					type="button"
					class="btn-primary-sm"
					onclick={insertImage}
					disabled={!insertUrl.trim()}
				>
					<svg
						width="12"
						height="12"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2.5"
						><rect x="3" y="3" width="18" height="18" rx="2" /><circle
							cx="8.5"
							cy="8.5"
							r="1.5"
						/><polyline points="21 15 16 10 5 21" /></svg
					>
					Sisipkan
				</button>
			</div>
		</div>
	</div>
{/if}

<!-- ══════════════ EDIT IMAGE DIALOG ══════════════ -->
{#if showEditDialog}
	<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
	<div
		class="dialog-backdrop"
		onclick={closeEditDialog}
		role="dialog"
		aria-modal="true"
		aria-label="Edit Image"
	>
		<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
		<div
			class="dialog-panel"
			onclick={(e) => e.stopPropagation()}
			onkeydown={(e) => {
				if (e.key === 'Enter') applyEditImage();
				if (e.key === 'Escape') closeEditDialog();
			}}
		>
			<div class="dialog-header">
				<div class="dialog-title">
					<svg
						width="15"
						height="15"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path
							d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"
						/></svg
					>
					Edit Gambar
				</div>
				<button type="button" class="dialog-close" onclick={closeEditDialog} aria-label="Tutup">
					<svg
						width="14"
						height="14"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2.5"
						><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg
					>
				</button>
			</div>
			<div class="dialog-body">
				<div class="form-field">
					<label for="edit-url" class="form-label">URL Gambar</label>
					<input
						id="edit-url"
						bind:this={editInputEl}
						type="url"
						bind:value={editUrl}
						placeholder="https://example.com/image.png"
						class="form-input"
					/>
				</div>
				{#if editUrl}
					<div class="img-preview">
						<img src={editUrl} alt={editAlt || 'preview'} class="img-preview__thumb" />
					</div>
				{/if}
				<div class="form-field">
					<label for="edit-alt" class="form-label"
						>Teks Alt <span class="form-optional">opsional</span></label
					>
					<input
						id="edit-alt"
						type="text"
						bind:value={editAlt}
						placeholder="Deskripsi gambar..."
						class="form-input"
					/>
				</div>
			</div>
			<div class="dialog-footer">
				<button type="button" class="btn-ghost-sm" onclick={closeEditDialog}>Batal</button>
				<button
					type="button"
					class="btn-primary-sm"
					onclick={applyEditImage}
					disabled={!editUrl.trim()}
				>
					<svg
						width="12"
						height="12"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2.5"
						><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" /><polyline
							points="17 21 17 13 7 13 7 21"
						/><polyline points="7 3 7 8 15 8" /></svg
					>
					Simpan
				</button>
			</div>
		</div>
	</div>
{/if}

<!-- ══════════════ ATTACHMENT DIALOG ══════════════ -->
{#if showAttachmentDialog}
	<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
	<div
		class="dialog-backdrop"
		onclick={closeAttachmentDialog}
		role="dialog"
		aria-modal="true"
		aria-label="Sisipkan Lampiran File"
	>
		<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
		<div
			class="dialog-panel"
			onclick={(e) => e.stopPropagation()}
			onkeydown={(e) => {
				if (e.key === 'Enter' && attachmentUrl) insertAttachment();
				if (e.key === 'Escape') closeAttachmentDialog();
			}}
		>
			<div class="dialog-header">
				<div class="dialog-title">
					<svg
						width="15"
						height="15"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2.5"
						><path
							d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"
						/></svg
					>
					Sisipkan Lampiran File
				</div>
				<button
					type="button"
					class="dialog-close"
					onclick={closeAttachmentDialog}
					aria-label="Tutup"
				>
					<svg
						width="14"
						height="14"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2.5"
						><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg
					>
				</button>
			</div>

			<div class="dialog-body space-y-4">
				{#if attachmentError}
					<div
						class="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700"
					>
						<svg
							width="14"
							height="14"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2.5"
							><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line
								x1="12"
								y1="16"
								x2="12.01"
								y2="16"
							/></svg
						>
						<span>{attachmentError}</span>
					</div>
				{/if}

				<!-- Dropzone Upload Area -->
				<div class="upload-zone">
					<label for="att-file" class="upload-dropzone">
						{#if isUploadingAttachment}
							<div class="flex flex-col items-center justify-center gap-2 py-3 text-zinc-600">
								<svg
									class="spin-icon"
									width="22"
									height="22"
									viewBox="0 0 24 24"
									fill="none"
									stroke="currentColor"
									stroke-width="2"><path d="M21 12a9 9 0 1 1-6.219-8.56" /></svg
								>
								<span class="text-xs font-medium text-zinc-700">Mengunggah file lampiran...</span>
							</div>
						{:else}
							<div
								class="mb-2 flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-100 text-zinc-700"
							>
								<svg
									width="20"
									height="20"
									viewBox="0 0 24 24"
									fill="none"
									stroke="currentColor"
									stroke-width="1.75"
									><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline
										points="17 8 12 3 7 8"
									/><line x1="12" y1="3" x2="12" y2="15" /></svg
								>
							</div>
							<span class="mb-2 text-xs font-medium text-zinc-900"
								>Klik atau seret berkas lampiran di sini</span
							>
							<div class="mt-1 flex flex-wrap items-center justify-center gap-1.5">
								<span class="badge-pill-tag">PDF</span>
								<span class="badge-pill-tag">DOCX</span>
								<span class="badge-pill-tag">ZIP</span>
								<span class="badge-pill-tag">XLSX</span>
								<span class="badge-pill-tag">PPTX</span>
								<span class="badge-pill-tag badge-pill-tag--info">Maks 20MB</span>
							</div>
						{/if}
					</label>
					<input
						id="att-file"
						type="file"
						class="sr-only"
						onchange={handleAttachmentFileUpload}
						disabled={isUploadingAttachment}
					/>
				</div>

				<!-- Uploaded File Preview Card (Spacious Space below dropzone) -->
				{#if attachmentUrl}
					<div
						class="mt-4 flex items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-zinc-50 p-3.5"
					>
						<div class="flex min-w-0 items-center gap-3">
							<div
								class="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-700"
							>
								<svg
									width="18"
									height="18"
									viewBox="0 0 24 24"
									fill="none"
									stroke="currentColor"
									stroke-width="1.75"
									><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline
										points="14 2 14 8 20 8"
									/></svg
								>
							</div>
							<div class="flex min-w-0 flex-col">
								<span class="truncate text-xs font-medium text-zinc-900" title={attachmentName}
									>{attachmentName}</span
								>
								<span class="mt-0.5 font-mono text-[11px] font-normal text-zinc-500"
									>{formatFileSize(attachmentSize)}</span
								>
							</div>
						</div>

						<button
							type="button"
							class="flex-shrink-0 rounded-md border border-rose-200 px-2.5 py-1.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-50"
							onclick={() => {
								attachmentUrl = '';
								attachmentName = '';
								attachmentSize = 0;
							}}
						>
							Hapus File
						</button>
					</div>
				{/if}
			</div>

			<div class="dialog-footer">
				<button type="button" class="btn-ghost-sm" onclick={closeAttachmentDialog}>Batal</button>
				<button
					type="button"
					class="btn-primary-sm"
					onclick={insertAttachment}
					disabled={!attachmentUrl || isUploadingAttachment}
				>
					<svg
						width="12"
						height="12"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2.5"
						><path
							d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"
						/></svg
					>
					Sisipkan
				</button>
			</div>
		</div>
	</div>
{/if}

<!-- ══════════════ EDITOR ROOT ══════════════ -->
<div class="editor-root" class:editor-root--disabled={disabled} bind:this={editorRoot}>
	<!-- ── MAIN TOOLBAR ── -->
	{#if editor && !disabled}
		<div class="toolbar" role="toolbar" aria-label="Format teks">
			<div class="toolbar-group">
				<button
					type="button"
					class="tb-btn"
					class:tb-btn--on={isBold}
					onclick={() => editor?.chain().focus().toggleBold().run()}
					aria-label="Bold"
					aria-pressed={isBold}
					data-tooltip="Bold ⌘B"
				>
					<svg
						width="14"
						height="14"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2.5"
						><path d="M6 4h8a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z" /><path
							d="M6 12h9a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"
						/></svg
					>
				</button>
				<button
					type="button"
					class="tb-btn"
					class:tb-btn--on={isItalic}
					onclick={() => editor?.chain().focus().toggleItalic().run()}
					aria-label="Italic"
					aria-pressed={isItalic}
					data-tooltip="Italic ⌘I"
				>
					<svg
						width="14"
						height="14"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2.5"
						><line x1="19" y1="4" x2="10" y2="4" /><line x1="14" y1="20" x2="5" y2="20" /><line
							x1="15"
							y1="4"
							x2="9"
							y2="20"
						/></svg
					>
				</button>
				<button
					type="button"
					class="tb-btn"
					class:tb-btn--on={isCodeBlock}
					onclick={() => editor?.chain().focus().toggleCodeBlock().run()}
					aria-label="Code block"
					aria-pressed={isCodeBlock}
					data-tooltip="Code Block Box ⌘E"
				>
					<svg
						width="14"
						height="14"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2.5"
						><rect x="3" y="3" width="18" height="18" rx="2" /><polyline
							points="9 8 5 12 9 16"
						/><polyline points="15 8 19 12 15 16" /></svg
					>
				</button>
			</div>

			<div class="toolbar-sep"></div>

			<div class="toolbar-group">
				{#each [1, 2, 3] as level}
					<button
						type="button"
						class="tb-btn tb-btn--text"
						class:tb-btn--on={level === 1 ? isHeading1 : level === 2 ? isHeading2 : isHeading3}
						onclick={() =>
							editor
								?.chain()
								.focus()
								.toggleHeading({ level: level as 1 | 2 | 3 })
								.run()}
						aria-label="Heading {level}"
						data-tooltip="Heading {level}">H{level}</button
					>
				{/each}
			</div>

			<div class="toolbar-sep"></div>

			<div class="toolbar-group">
				<button
					type="button"
					class="tb-btn"
					class:tb-btn--on={isBulletList}
					onclick={() => editor?.chain().focus().toggleBulletList().run()}
					aria-label="Bullet list"
					data-tooltip="Bullet list"
				>
					<svg
						width="14"
						height="14"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2.5"
						><line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line
							x1="8"
							y1="18"
							x2="21"
							y2="18"
						/><line x1="3" y1="6" x2="3.01" y2="6" /><line x1="3" y1="12" x2="3.01" y2="12" /><line
							x1="3"
							y1="18"
							x2="3.01"
							y2="18"
						/></svg
					>
				</button>
				<button
					type="button"
					class="tb-btn"
					class:tb-btn--on={isOrderedList}
					onclick={() => editor?.chain().focus().toggleOrderedList().run()}
					aria-label="Numbered list"
					data-tooltip="Numbered list"
				>
					<svg
						width="14"
						height="14"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2.5"
						><line x1="10" y1="6" x2="21" y2="6" /><line x1="10" y1="12" x2="21" y2="12" /><line
							x1="10"
							y1="18"
							x2="21"
							y2="18"
						/><path d="M4 6h1v4" /><path d="M4 10h2" /><path
							d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"
						/></svg
					>
				</button>
				<button
					type="button"
					class="tb-btn"
					class:tb-btn--on={isCodeBlock}
					onclick={() => editor?.chain().focus().toggleCodeBlock().run()}
					aria-label="Code block"
					data-tooltip="Code block"
				>
					<svg
						width="14"
						height="14"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2.5"
						><rect x="3" y="3" width="18" height="18" rx="2" /><polyline
							points="9 8 5 12 9 16"
						/><polyline points="15 8 19 12 15 16" /></svg
					>
				</button>
				<button
					type="button"
					class="tb-btn"
					class:tb-btn--on={isBlockquote}
					onclick={() => editor?.chain().focus().toggleBlockquote().run()}
					aria-label="Quote"
					data-tooltip="Quote"
				>
					<svg
						width="14"
						height="14"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2.5"
						><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg
					>
				</button>
			</div>

			<div class="toolbar-sep"></div>

			<div class="toolbar-group">
				<button
					type="button"
					class="tb-btn"
					class:tb-btn--on={isLink}
					onclick={openLinkBox}
					aria-label="Sisipkan Link"
					aria-pressed={isLink}
					data-tooltip="Sisipkan Link ⌘K"
				>
					<svg
						width="14"
						height="14"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2.5"
						><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path
							d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"
						/></svg
					>
				</button>
				<button
					type="button"
					class="tb-btn tb-btn--img"
					onclick={openInsertDialog}
					aria-label="Insert image"
					data-tooltip="Insert image"
				>
					<svg
						width="14"
						height="14"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2.5"
						><rect x="3" y="3" width="18" height="18" rx="2" /><circle
							cx="8.5"
							cy="8.5"
							r="1.5"
						/><polyline points="21 15 16 10 5 21" /></svg
					>
				</button>
				<button
					type="button"
					class="tb-btn tb-btn--attachment"
					onclick={openAttachmentDialog}
					aria-label="Sisipkan Lampiran"
					data-tooltip="Sisipkan Lampiran File"
				>
					<svg
						width="14"
						height="14"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2.5"
						><path
							d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"
						/></svg
					>
				</button>
			</div>

			<div class="toolbar-group toolbar-group--end">
				<button
					type="button"
					class="tb-btn"
					onclick={() => editor?.chain().focus().undo().run()}
					disabled={!canUndo}
					aria-label="Undo"
					data-tooltip="Undo ⌘Z"
				>
					<svg
						width="14"
						height="14"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2.5"
						><path d="M3 7v6h6" /><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" /></svg
					>
				</button>
				<button
					type="button"
					class="tb-btn"
					onclick={() => editor?.chain().focus().redo().run()}
					disabled={!canRedo}
					aria-label="Redo"
					data-tooltip="Redo ⌘Y"
				>
					<svg
						width="14"
						height="14"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2.5"
						><path d="M21 7v6h-6" /><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3l3 2.7" /></svg
					>
				</button>
			</div>
		</div>
	{/if}

	<!-- ProseMirror canvas (no wrapper needed — menus use position:fixed) -->
	<div bind:this={element} class="editor-content"></div>

	<!-- ── STATUS BAR ── -->
	<div class="statusbar">
		<div class="statusbar-left">
			<span class="statusbar-brand">TipTap</span>
			<span class="statusbar-dot">·</span>
			<span class="statusbar-autosave statusbar-autosave--{saveStatus}">
				{#if saveStatus === 'saving'}
					<svg
						class="spin-icon"
						width="11"
						height="11"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2.5"><path d="M21 12a9 9 0 1 1-6.219-8.56" /></svg
					>
					<span>Menyimpan otomatis...</span>
				{:else if saveStatus === 'saved'}
					<svg
						width="11"
						height="11"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2.5"><polyline points="20 6 9 17 4 12" /></svg
					>
					<span
						>Tersimpan {lastSavedAt
							? lastSavedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
							: ''}</span
					>
				{:else if saveStatus === 'unsaved'}
					<svg
						width="11"
						height="11"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2.5"
						><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line
							x1="12"
							y1="16"
							x2="12.01"
							y2="16"
						/></svg
					>
					<span>Belum disimpan</span>
				{:else if saveStatus === 'error'}
					<svg
						width="11"
						height="11"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2.5"
						><circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line
							x1="9"
							y1="9"
							x2="15"
							y2="15"
						/></svg
					>
					<span>Gagal menyimpan otomatis</span>
				{/if}
			</span>
		</div>
		<div class="statusbar-stats">
			<span>{wordCount} kata</span>
			<span class="statusbar-dot">·</span>
			<span>{charCount} kar.</span>
		</div>
	</div>
</div>

<!-- ══════════════ FLOATING: TEXT BUBBLE MENU (position:fixed) ══════════════ -->
<!-- Rendered OUTSIDE editor-root so overflow:hidden can't clip it -->
{#if bubbleVisible && !isImage}
	<div
		class="editor-float-menu bubble-menu"
		style="left:{bubbleX}px; top:{bubbleY}px;"
		role="toolbar"
		aria-label="Text formatting"
	>
		<div class="float-caret float-caret--down"></div>

		<div class="float-group">
			<button
				type="button"
				class="float-btn"
				class:float-btn--on={isBold}
				onmousedown={(e) => {
					e.preventDefault();
					editor?.chain().focus().toggleBold().run();
				}}
				aria-label="Bold"
				title="Bold ⌘B"
			>
				<svg
					width="12"
					height="12"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2.5"
					><path d="M6 4h8a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z" /><path
						d="M6 12h9a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"
					/></svg
				>
			</button>
			<button
				type="button"
				class="float-btn"
				class:float-btn--on={isItalic}
				onmousedown={(e) => {
					e.preventDefault();
					editor?.chain().focus().toggleItalic().run();
				}}
				aria-label="Italic"
				title="Italic ⌘I"
			>
				<svg
					width="12"
					height="12"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2.5"
					><line x1="19" y1="4" x2="10" y2="4" /><line x1="14" y1="20" x2="5" y2="20" /><line
						x1="15"
						y1="4"
						x2="9"
						y2="20"
					/></svg
				>
			</button>
			<button
				type="button"
				class="float-btn"
				class:float-btn--on={isCodeBlock}
				onmousedown={(e) => {
					e.preventDefault();
					editor?.chain().focus().toggleCodeBlock().run();
				}}
				aria-label="Code Block Terminal Box"
				title="Code Block (Box Terminal)"
			>
				<svg
					width="12"
					height="12"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2.5"
					><rect x="3" y="3" width="18" height="18" rx="2" /><polyline
						points="9 8 5 12 9 16"
					/><polyline points="15 8 19 12 15 16" /></svg
				>
			</button>
			<button
				type="button"
				class="float-btn"
				class:float-btn--on={isLink}
				onmousedown={(e) => {
					e.preventDefault();
					openLinkBox();
				}}
				aria-label="Sisipkan Link"
				title="Sisipkan Link ⌘K"
			>
				<svg
					width="12"
					height="12"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2.5"
					><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path
						d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"
					/></svg
				>
			</button>
		</div>

		<div class="float-sep"></div>

		<div class="float-group">
			<button
				type="button"
				class="float-btn float-btn--label"
				class:float-btn--on={isHeading1}
				onmousedown={(e) => {
					e.preventDefault();
					editor?.chain().focus().toggleHeading({ level: 1 }).run();
				}}
				title="H1">H1</button
			>
			<button
				type="button"
				class="float-btn float-btn--label"
				class:float-btn--on={isHeading2}
				onmousedown={(e) => {
					e.preventDefault();
					editor?.chain().focus().toggleHeading({ level: 2 }).run();
				}}
				title="H2">H2</button
			>
			<button
				type="button"
				class="float-btn float-btn--label"
				class:float-btn--on={isHeading3}
				onmousedown={(e) => {
					e.preventDefault();
					editor?.chain().focus().toggleHeading({ level: 3 }).run();
				}}
				title="H3">H3</button
			>
		</div>

		<div class="float-sep"></div>

		<div class="float-group">
			<button
				type="button"
				class="float-btn"
				class:float-btn--on={isBulletList}
				onmousedown={(e) => {
					e.preventDefault();
					editor?.chain().focus().toggleBulletList().run();
				}}
				title="Bullet list"
			>
				<svg
					width="12"
					height="12"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2.5"
					><line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line
						x1="8"
						y1="18"
						x2="21"
						y2="18"
					/><line x1="3" y1="6" x2="3.01" y2="6" /><line x1="3" y1="12" x2="3.01" y2="12" /><line
						x1="3"
						y1="18"
						x2="3.01"
						y2="18"
					/></svg
				>
			</button>
			<button
				type="button"
				class="float-btn"
				class:float-btn--on={isOrderedList}
				onmousedown={(e) => {
					e.preventDefault();
					editor?.chain().focus().toggleOrderedList().run();
				}}
				title="Numbered list"
			>
				<svg
					width="12"
					height="12"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2.5"
					><line x1="10" y1="6" x2="21" y2="6" /><line x1="10" y1="12" x2="21" y2="12" /><line
						x1="10"
						y1="18"
						x2="21"
						y2="18"
					/><path d="M4 6h1v4" /><path d="M4 10h2" /><path
						d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"
					/></svg
				>
			</button>
			<button
				type="button"
				class="float-btn"
				class:float-btn--on={isBlockquote}
				onmousedown={(e) => {
					e.preventDefault();
					editor?.chain().focus().toggleBlockquote().run();
				}}
				title="Quote"
			>
				<svg
					width="12"
					height="12"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2.5"
					><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg
				>
			</button>
		</div>
	</div>
{/if}

<!-- ══════════════ FLOATING: IMAGE TOOLBAR (position:fixed, click-only) ══════════════ -->
{#if imgToolbarVisible && isImage}
	<div
		class="editor-float-menu image-menu"
		style="left:{imgToolbarX}px; top:{imgToolbarY}px;"
		role="toolbar"
		aria-label="Image options"
	>
		<div class="float-caret float-caret--down"></div>

		<!-- Context chip -->
		<span class="image-chip" aria-hidden="true">
			<svg
				width="10"
				height="10"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2.5"
				><rect x="3" y="3" width="18" height="18" rx="2" /><circle
					cx="8.5"
					cy="8.5"
					r="1.5"
				/><polyline points="21 15 16 10 5 21" /></svg
			>
			Gambar
		</span>

		<div class="float-sep"></div>

		<!-- Alignment group -->
		<div class="float-group" role="group" aria-label="Alignment">
			<button
				type="button"
				class="float-btn"
				class:float-btn--on={activeImageAlign === 'left'}
				onmousedown={(e) => {
					e.preventDefault();
					setImageAlignment('left');
				}}
				title="Kiri"
			>
				<svg
					width="12"
					height="12"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2.5"
					><line x1="17" y1="10" x2="3" y2="10" /><line x1="21" y1="6" x2="3" y2="6" /><line
						x1="21"
						y1="14"
						x2="3"
						y2="14"
					/><line x1="17" y1="18" x2="3" y2="18" /></svg
				>
			</button>
			<button
				type="button"
				class="float-btn"
				class:float-btn--on={activeImageAlign === 'center'}
				onmousedown={(e) => {
					e.preventDefault();
					setImageAlignment('center');
				}}
				title="Tengah"
			>
				<svg
					width="12"
					height="12"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2.5"
					><line x1="21" y1="10" x2="3" y2="10" /><line x1="21" y1="6" x2="3" y2="6" /><line
						x1="21"
						y1="14"
						x2="3"
						y2="14"
					/><line x1="21" y1="18" x2="3" y2="18" /></svg
				>
			</button>
			<button
				type="button"
				class="float-btn"
				class:float-btn--on={activeImageAlign === 'right'}
				onmousedown={(e) => {
					e.preventDefault();
					setImageAlignment('right');
				}}
				title="Kanan"
			>
				<svg
					width="12"
					height="12"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2.5"
					><line x1="21" y1="10" x2="7" y2="10" /><line x1="21" y1="6" x2="3" y2="6" /><line
						x1="21"
						y1="14"
						x2="7"
						y2="14"
					/><line x1="21" y1="18" x2="3" y2="18" /></svg
				>
			</button>
			<button
				type="button"
				class="float-btn"
				class:float-btn--on={activeImageAlign === 'full'}
				onmousedown={(e) => {
					e.preventDefault();
					setImageAlignment('full');
				}}
				title="Full width"
			>
				<svg
					width="12"
					height="12"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2.5"
					><line x1="3" y1="6" x2="21" y2="6" /><rect
						x="3"
						y="10"
						width="18"
						height="4"
						rx="1"
					/><line x1="3" y1="18" x2="21" y2="18" /></svg
				>
			</button>
		</div>

		<div class="float-sep"></div>

		<!-- Edit button -->
		<button
			type="button"
			class="float-btn float-btn--edit"
			onmousedown={(e) => {
				e.preventDefault();
				openEditDialog();
			}}
			title="Edit gambar"
		>
			<svg
				width="12"
				height="12"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2.5"
				><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path
					d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"
				/></svg
			>
		</button>

		<!-- Delete button -->
		<button
			type="button"
			class="float-btn float-btn--del"
			onmousedown={(e) => {
				e.preventDefault();
				deleteImage();
			}}
			title="Hapus gambar"
		>
			<svg
				width="12"
				height="12"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2.5"
				><polyline points="3 6 5 6 21 6" /><path
					d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"
				/></svg
			>
		</button>
	</div>
{/if}

<style>
	/* Z-INDEX SCALE: toolbar=10 | floating=20 | dialog=30 */

	.editor-root {
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 8px;
		box-shadow: none;
		display: flex;
		flex-direction: column;
		min-height: 380px;
		overflow: hidden;
		transition:
			border-color var(--motion-state),
			box-shadow var(--motion-state);
	}
	.editor-root:focus-within {
		border-color: var(--primary);
		box-shadow: 0 0 0 3px rgba(24, 24, 27, 0.08);
	}
	.editor-root--disabled {
		opacity: 0.6;
		pointer-events: none;
	}

	/* ── Toolbar ── */
	.toolbar {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 2px;
		padding: 6px 8px;
		background: var(--surface-sidebar);
		border-bottom: 1px solid var(--border);
		position: sticky;
		top: 0;
		z-index: 10;
	}
	.toolbar-group {
		display: flex;
		align-items: center;
		gap: 1px;
	}
	.toolbar-group--end {
		margin-left: auto;
	}
	.toolbar-sep {
		width: 1px;
		height: 18px;
		background: var(--border);
		margin: 0 6px;
		flex-shrink: 0;
	}

	.tb-btn {
		position: relative;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 30px;
		height: 30px;
		border-radius: 6px;
		border: 1px solid transparent;
		background: transparent;
		color: var(--on-surface-subtle);
		cursor: pointer;
		transition:
			background-color var(--motion-state),
			color var(--motion-state),
			border-color var(--motion-state);
		font-family: var(--font-body);
		font-size: 11px;
		font-weight: 600;
	}
	.tb-btn:hover:not(:disabled) {
		background: var(--surface);
		border-color: var(--border);
		color: var(--on-surface);
	}
	.tb-btn--on {
		background: var(--surface-subtle) !important;
		border-color: var(--border-hover) !important;
		color: var(--on-surface) !important;
	}
	.tb-btn--img:hover:not(:disabled),
	.tb-btn--attachment:hover:not(:disabled) {
		background: var(--surface) !important;
		border-color: var(--border-hover) !important;
		color: var(--on-surface) !important;
	}
	.attachment-preview-box {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 10px 12px;
		background: var(--surface-sidebar);
		border: 1px solid var(--border);
		border-radius: 6px;
		margin-top: 10px;
	}
	.tb-btn:disabled {
		opacity: 0.35;
		cursor: not-allowed;
	}
	.tb-btn--text {
		font-size: 11px;
	}

	.tb-btn[data-tooltip]::after {
		content: attr(data-tooltip);
		position: absolute;
		bottom: calc(100% + 6px);
		left: 50%;
		transform: translateX(-50%);
		white-space: nowrap;
		background: var(--on-surface);
		color: var(--on-primary);
		font-family: var(--font-body);
		font-size: 11px;
		font-weight: 500;
		line-height: 16px;
		padding: 4px 8px;
		border-radius: 6px;
		pointer-events: none;
		opacity: 0;
		transition: opacity var(--motion-state);
		z-index: 10;
	}
	.tb-btn[data-tooltip]:hover::after {
		opacity: 1;
	}

	/* ── Status bar ── */
	.statusbar {
		margin-top: auto;
		padding: 6px 12px;
		background: var(--surface-sidebar);
		border-top: 1px solid var(--border);
		display: flex;
		align-items: center;
		justify-content: space-between;
		font-family: var(--font-mono);
		font-size: 11px;
		line-height: 16px;
		color: var(--muted);
		flex-shrink: 0;
		font-variant-numeric: tabular-nums;
	}
	.statusbar-left {
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.statusbar-brand {
		font-weight: 500;
		letter-spacing: 0;
	}
	.statusbar-stats {
		display: flex;
		align-items: center;
		gap: 5px;
	}
	.statusbar-dot {
		opacity: 0.5;
	}

	.statusbar-autosave {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		font-family: var(--font-body);
		font-size: 11px;
		font-weight: 500;
		transition: color var(--motion-state);
	}
	.statusbar-autosave--saved {
		color: var(--emerald-text);
	}
	.statusbar-autosave--unsaved {
		color: var(--amber-text);
	}
	.statusbar-autosave--saving {
		color: var(--on-surface-subtle);
	}
	.statusbar-autosave--error {
		color: var(--rose-text);
	}

	@keyframes spin {
		from {
			transform: rotate(0deg);
		}
		to {
			transform: rotate(360deg);
		}
	}
	.spin-icon {
		animation: spin 1s linear infinite;
	}

	/* Floating menus */
	:global(.editor-float-menu) {
		position: fixed;
		z-index: 20;
		transform: translate(-50%, -100%);
		display: flex;
		align-items: center;
		gap: 2px;
		padding: 4px 6px;
		border-radius: 8px;
		pointer-events: auto;
		white-space: nowrap;
		animation: floatIn 100ms ease-out both;
	}
	@keyframes floatIn {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}

	:global(.float-caret) {
		position: absolute;
		bottom: -5px;
		left: 50%;
		transform: translateX(-50%);
		width: 0;
		height: 0;
		border-style: solid;
		border-width: 5px 5px 0 5px;
	}

	:global(.bubble-menu),
	:global(.image-menu) {
		background: var(--surface);
		border: 1px solid var(--border);
		box-shadow:
			0 4px 16px rgba(24, 24, 27, 0.08),
			0 1px 3px rgba(24, 24, 27, 0.04);
	}
	:global(.bubble-menu .float-caret),
	:global(.image-menu .float-caret) {
		border-color: var(--border) transparent transparent transparent;
	}
	:global(.bubble-menu::after),
	:global(.image-menu::after) {
		content: '';
		position: absolute;
		bottom: -4px;
		left: 50%;
		transform: translateX(-50%);
		width: 0;
		height: 0;
		border-style: solid;
		border-width: 4px 4px 0 4px;
		border-color: var(--surface) transparent transparent transparent;
	}

	:global(.image-chip) {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		font-family: var(--font-body);
		font-size: 11px;
		font-weight: 500;
		color: var(--muted);
		padding: 0 4px;
		flex-shrink: 0;
		border-right: 1px solid var(--border);
		padding-right: 8px;
		margin-right: 2px;
	}

	:global(.float-group) {
		display: flex;
		align-items: center;
		gap: 1px;
	}
	:global(.float-sep) {
		width: 1px;
		height: 16px;
		background: var(--border);
		margin: 0 4px;
		flex-shrink: 0;
	}

	:global(.float-btn) {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 26px;
		height: 26px;
		border-radius: 6px;
		border: 1px solid transparent;
		background: transparent;
		color: var(--on-surface-subtle);
		cursor: pointer;
		transition:
			background-color var(--motion-state),
			color var(--motion-state);
		flex-shrink: 0;
		font-family: var(--font-body);
		font-size: 10.5px;
		font-weight: 600;
	}
	:global(.float-btn:hover) {
		background: var(--surface-subtle);
		color: var(--on-surface);
	}
	:global(.float-btn--on) {
		background: var(--surface-subtle) !important;
		color: var(--on-surface) !important;
		border-color: var(--border-hover) !important;
	}
	:global(.float-btn--label) {
		width: 22px;
	}
	:global(.float-btn--edit:hover) {
		background: var(--surface-subtle) !important;
		color: var(--on-surface) !important;
	}
	:global(.float-btn--del:hover) {
		background: var(--rose-bg) !important;
		color: var(--rose-text) !important;
	}

	/* ── ProseMirror ── */
	.editor-content {
		flex: 1;
		min-height: 300px;
		max-height: 580px;
		overflow-y: auto;
		display: flex;
		flex-direction: column;
	}
	:global(.editor-content .ProseMirror) {
		flex: 1;
		outline: none;
		padding: 20px 24px;
		min-height: 280px;
		box-sizing: border-box;
		font-family: var(--font-body);
		font-size: 14px;
		color: var(--on-surface);
		line-height: 1.7;
	}
	:global(.editor-content .ProseMirror > * + *) {
		margin-top: 0.75em;
	}
	:global(.editor-content .ProseMirror p) {
		margin: 0;
	}
	:global(.editor-content .ProseMirror h1) {
		font-family: var(--font-body);
		font-size: 22px;
		font-weight: 600;
		color: var(--on-surface);
		letter-spacing: -0.3px;
		line-height: 30px;
	}
	:global(.editor-content .ProseMirror h2) {
		font-family: var(--font-body);
		font-size: 17px;
		font-weight: 600;
		color: var(--on-surface);
		line-height: 24px;
	}
	:global(.editor-content .ProseMirror h3) {
		font-family: var(--font-body);
		font-size: 15px;
		font-weight: 600;
		color: var(--on-surface);
		line-height: 22px;
	}
	:global(.editor-content .ProseMirror code) {
		font-family: var(--font-mono);
		background: var(--surface-subtle);
		border: 1px solid var(--border);
		border-radius: 4px;
		padding: 1px 5px;
		color: var(--on-surface);
		font-size: 0.9em;
	}
	:global(.editor-content .ProseMirror a),
	:global(.tiptap-link) {
		color: var(--on-surface);
		text-decoration: underline;
		text-underline-offset: 3px;
		font-weight: 500;
		transition: color var(--motion-state);
		cursor: pointer;
	}
	:global(.editor-content .ProseMirror a:hover),
	:global(.tiptap-link:hover) {
		color: var(--on-surface-subtle);
	}

	/* Code block wrapper */
	:global(.tiptap-code-block-wrapper) {
		margin: 16px 0;
		border-radius: 8px;
		border: 1px solid var(--border);
		background: var(--surface-sidebar);
		overflow: hidden;
		box-shadow: none;
	}
	:global(.code-block-header) {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 8px 12px;
		background: var(--surface-subtle);
		border-bottom: 1px solid var(--border);
		user-select: none;
	}
	:global(.mac-dots) {
		display: none;
	}
	:global(.mac-dot) {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		display: inline-block;
		background: var(--border-hover);
	}
	:global(.mac-dot--red),
	:global(.mac-dot--yellow),
	:global(.mac-dot--green) {
		background: var(--border-hover);
		border: none;
	}
	:global(.code-block-lang) {
		font-family: var(--font-mono);
		font-size: 12px;
		font-weight: 400;
		color: var(--muted);
		letter-spacing: 0;
	}
	:global(.code-block-lang__tag) {
		background: var(--surface);
		padding: 2px 6px;
		border-radius: 4px;
		border: 1px solid var(--border);
		color: var(--on-surface-subtle);
	}
	:global(.code-copy-btn) {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		height: 26px;
		padding: 0 8px;
		font-family: var(--font-body);
		font-size: 11px;
		font-weight: 500;
		color: var(--on-surface-subtle);
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 6px;
		cursor: pointer;
		transition:
			background-color var(--motion-state),
			border-color var(--motion-state),
			color var(--motion-state);
		user-select: none;
	}
	:global(.code-copy-btn:hover) {
		color: var(--on-surface);
		background: var(--surface-sidebar);
		border-color: var(--border-hover);
	}
	:global(.code-copy-btn--copied) {
		color: var(--emerald-text) !important;
		background: var(--emerald-bg) !important;
		border-color: var(--emerald-border) !important;
	}
	:global(.tiptap-code-block-wrapper pre) {
		margin: 0 !important;
		padding: 14px 16px !important;
		background: var(--surface-sidebar) !important;
		border: none !important;
		border-radius: 0 !important;
		font-family: var(--font-mono);
		font-size: 13px;
		line-height: 20px;
		color: var(--on-surface);
		overflow-x: auto;
	}
	:global(.tiptap-code-block-wrapper pre code) {
		background: transparent !important;
		border: none !important;
		padding: 0 !important;
		color: inherit !important;
		font-size: inherit !important;
	}

	/* Dialog overlays (Tiptap internal) */
	.dialog-backdrop {
		position: fixed;
		inset: 0;
		background: rgba(24, 24, 27, 0.2);
		z-index: 99990;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 20px;
		animation: fadeIn 100ms ease-out both;
	}
	.dialog-backdrop--transparent {
		background: transparent !important;
	}
	.link-floating-box {
		position: fixed;
		z-index: 100000;
		width: 360px;
		max-width: calc(100vw - 32px);
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 12px;
		box-shadow:
			0 8px 24px rgba(24, 24, 27, 0.1),
			0 2px 6px rgba(24, 24, 27, 0.04);
		animation: popIn 100ms ease-out both;
	}
	@keyframes popIn {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}
	.link-box-input {
		width: 100%;
		height: 36px;
		padding: 0 10px 0 34px !important;
		font-size: 13px;
		font-weight: 400;
		color: var(--on-surface);
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 6px;
		outline: none;
		transition:
			border-color var(--motion-state),
			box-shadow var(--motion-state);
	}
	.link-box-input:focus {
		border-color: var(--primary);
		box-shadow: 0 0 0 3px rgba(24, 24, 27, 0.08);
	}
	.link-box-input-sub {
		width: 100%;
		height: 36px;
		padding: 0 10px !important;
		font-size: 13px;
		font-weight: 400;
		color: var(--on-surface);
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 6px;
		outline: none;
		transition:
			border-color var(--motion-state),
			box-shadow var(--motion-state);
	}
	.link-box-input-sub:focus {
		border-color: var(--primary);
		box-shadow: 0 0 0 3px rgba(24, 24, 27, 0.08);
	}
	.link-box-btn-apply {
		height: 34px;
		padding: 0 14px;
		font-size: 13px;
		font-weight: 500;
		color: var(--on-primary);
		background: var(--primary);
		border: 1px solid var(--primary);
		border-radius: 6px;
		cursor: pointer;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 6px;
		transition:
			background-color var(--motion-state),
			border-color var(--motion-state);
		white-space: nowrap;
	}
	.link-box-btn-apply:hover:not(:disabled) {
		background: var(--primary-hover);
		border-color: var(--primary-hover);
	}
	.link-box-btn-apply:disabled {
		opacity: 0.45;
		cursor: not-allowed;
	}
	@keyframes fadeIn {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}
	.dialog-panel {
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 12px;
		box-shadow:
			0 8px 24px rgba(24, 24, 27, 0.1),
			0 2px 6px rgba(24, 24, 27, 0.04);
		width: 100%;
		max-width: 440px;
		overflow: hidden;
		animation: slideUp 180ms cubic-bezier(0.2, 0, 0, 1) both;
	}
	@keyframes slideUp {
		from {
			opacity: 0;
			transform: translateY(4px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}
	.dialog-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 16px 18px;
		border-bottom: 1px solid var(--border);
		background: var(--surface);
	}
	.dialog-title {
		display: flex;
		align-items: center;
		gap: 8px;
		font-family: var(--font-body);
		font-size: 14px;
		font-weight: 600;
		color: var(--on-surface);
	}
	.dialog-close {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 28px;
		height: 28px;
		border-radius: 6px;
		border: 1px solid var(--border);
		background: var(--surface);
		color: var(--muted);
		cursor: pointer;
		transition:
			background-color var(--motion-state),
			color var(--motion-state);
	}
	.dialog-close:hover {
		background: var(--surface-subtle);
		color: var(--on-surface);
	}
	.dialog-body {
		padding: 18px;
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.dialog-footer {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: 8px;
		padding: 12px 18px;
		border-top: 1px solid var(--border);
		background: var(--surface);
	}

	.form-field {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.form-label {
		display: flex;
		align-items: center;
		gap: 6px;
		font-family: var(--font-body);
		font-size: 13px;
		font-weight: 500;
		color: var(--on-surface);
	}
	.form-optional {
		font-weight: 400;
		font-size: 11px;
		color: var(--muted);
		background: var(--surface-subtle);
		border: 1px solid var(--border);
		border-radius: 9999px;
		padding: 1px 7px;
	}
	.form-input {
		width: 100%;
		height: 36px;
		padding: 0 10px;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 6px;
		font-family: var(--font-body);
		font-size: 13px;
		color: var(--on-surface);
		outline: none;
		transition:
			border-color var(--motion-state),
			box-shadow var(--motion-state);
	}
	.form-input:focus {
		border-color: var(--primary);
		box-shadow: 0 0 0 3px rgba(24, 24, 27, 0.08);
	}
	.form-input::placeholder {
		color: var(--muted);
	}

	.or-row {
		display: flex;
		align-items: center;
		gap: 10px;
	}
	.or-line {
		flex: 1;
		border: none;
		border-top: 1px solid var(--border);
	}
	.or-text {
		font-family: var(--font-body);
		font-size: 11px;
		color: var(--muted);
		font-weight: 500;
		white-space: nowrap;
	}

	.upload-zone {
		display: flex;
		width: 100%;
	}
	.upload-dropzone {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		width: 100%;
		padding: 20px 16px;
		background: var(--surface-sidebar);
		border: 1px dashed var(--border-hover);
		border-radius: 8px;
		cursor: pointer;
		transition:
			border-color var(--motion-state),
			background-color var(--motion-state);
		text-align: center;
	}
	.upload-dropzone:hover {
		border-color: var(--primary);
		background: var(--surface-subtle);
	}
	.badge-pill-tag {
		display: inline-flex;
		align-items: center;
		height: 22px;
		line-height: 1;
		font-family: var(--font-mono);
		font-size: 10.5px;
		font-weight: 500;
		padding: 0 7px;
		border-radius: 9999px;
		background: var(--surface-subtle);
		border: 1px solid var(--border);
		color: var(--on-surface-subtle);
		white-space: nowrap;
	}
	.badge-pill-tag--info {
		background: var(--surface);
		border-color: var(--border);
		color: var(--on-surface-subtle);
	}

	.img-preview {
		background: var(--surface-sidebar);
		border: 1px solid var(--border);
		border-radius: 6px;
		padding: 8px;
		display: flex;
		align-items: center;
		justify-content: center;
		max-height: 150px;
		overflow: hidden;
	}
	.img-preview__thumb {
		max-width: 100%;
		max-height: 134px;
		border-radius: 4px;
		object-fit: contain;
	}

	.btn-ghost-sm {
		height: 34px;
		padding: 0 12px;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 6px;
		font-family: var(--font-body);
		font-size: 12px;
		font-weight: 500;
		color: var(--on-surface);
		cursor: pointer;
		transition:
			background-color var(--motion-state),
			border-color var(--motion-state);
	}
	.btn-ghost-sm:hover {
		background: var(--surface-sidebar);
		border-color: var(--border-hover);
	}
	.btn-primary-sm {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		height: 34px;
		padding: 0 14px;
		background: var(--primary);
		border: 1px solid var(--primary);
		border-radius: 6px;
		font-family: var(--font-body);
		font-size: 12px;
		font-weight: 500;
		color: var(--on-primary);
		cursor: pointer;
		transition:
			background-color var(--motion-state),
			border-color var(--motion-state);
	}
	.btn-primary-sm:hover:not(:disabled) {
		background: var(--primary-hover);
		border-color: var(--primary-hover);
	}
	.btn-primary-sm:disabled {
		opacity: 0.45;
		cursor: not-allowed;
	}
</style>
