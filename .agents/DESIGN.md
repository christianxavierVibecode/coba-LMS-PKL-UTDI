---
name: 'PKL Mentor Workspace — V1'
description: 'Clean utilitarian SaaS workspace in strictly light monochrome zinc with 1px hairline borders, Inter + JetBrains Mono typography, and muted semantic status pills.'
---

## Overview

A calm, high-legibility utilitarian SaaS workspace built for PKL (Praktik Kerja Lapangan) mentors. Strictly light mode with a monochrome zinc palette, crisp 1px hairline borders, generous whitespace, and zero decorative clutter. All visible interface copy is written in formal, concise Indonesian.

## Colors

The palette is anchored on pure white main canvas (`#FFFFFF`), soft zinc sidebar (`#FAFAFA`), and deep zinc primary ink/actions (`#18181B`). Semantic colors are strictly reserved for tiny status dots and compact status pills—never for decorative surfaces or large banners.

```yaml
colors:
  surface: '#FFFFFF'
  on-surface: '#18181B'
  sidebar: '#FAFAFA'
  on-sidebar: '#18181B'
  surface-subtle: '#F4F4F5'
  on-surface-subtle: '#52525B'
  primary: '#18181B'
  on-primary: '#FFFFFF'
  muted: '#71717A'
  border: '#E4E4E7'
  border-hover: '#D4D4D8'
  amber-bg: '#FFFBEB'
  amber-text: '#B45309'
  amber-border: '#FDE68A'
  amber-dot: '#D97706'
  rose-bg: '#FFF1F2'
  rose-text: '#BE123C'
  rose-border: '#FECDD3'
  rose-dot: '#E11D48'
  emerald-bg: '#ECFDF5'
  emerald-text: '#047857'
  emerald-border: '#A7F3D0'
  emerald-dot: '#059669'
  slate-bg: '#F4F4F5'
  slate-text: '#52525B'
  slate-border: '#E4E4E7'
```

## Typography

Dual-font system pairing **Inter** for UI hierarchy and **JetBrains Mono** for dates, ratios (`14 / 16 hr`), NIMs, and counts. All numeric data, ratios, and counts enforce `tabular-nums`.

```yaml
typography:
  headline-lg:
    fontFamily: 'Inter'
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.4px
  headline-md:
    fontFamily: 'Inter'
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.2px
  title-sm:
    fontFamily: 'Inter'
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-md:
    fontFamily: 'Inter'
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: 'Inter'
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-md:
    fontFamily: 'Inter'
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  label-sm:
    fontFamily: 'Inter'
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.4px
  mono-md:
    fontFamily: 'JetBrains Mono'
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
    fontFeature: 'tnum'
  mono-sm:
    fontFamily: 'JetBrains Mono'
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0px
    fontFeature: 'tnum'
```

## Layout & Spacing

Desktop workspace shell with a fixed `240px` left sidebar (`#FAFAFA`, `1px solid #E4E4E7` right border) and a `#FFFFFF` main content area. Generous whitespace separates functional groups on a 4px/8px grid.

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
  3xl: 48px
```

## Elevation & Depth

Flat structural hierarchy using `1px solid #E4E4E7` hairline borders and subtle `#FAFAFA` / `#F4F4F5` tonal separation. No drop shadows on cards, tables, or sidebar; tiny elevation is reserved solely for floating overlays (menus/dialogs).

## Shapes

Crisp, understated radii suited for a utilitarian SaaS tool: `6px` for buttons, inputs, and active sidebar items; `8px` for cards and tables; `9999px` for status pills and indicator dots.

```yaml
rounded:
  sm: 4px
  DEFAULT: 6px
  md: 8px
  lg: 12px
  full: 9999px
```

## Motion & Micro-interaction

Fast, quiet state transitions (`100ms` ease-out) for hover borders and active tab indicators. Nothing bounces, loops, or animates layout geometry.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Formal, concise, neutral Indonesian. Direct labels without slang, filler, or exclamation marks.
- **Capitalisation:** Sentence case for headings, buttons, and table headers; uppercase micro-label (`11px`) for role tags (`MENTOR`) and sidebar group labels.
- **Terminology:** Consistent PKL mentoring terms (`Siswa`, `Tugas`, `Jurnal`, `Laporan PKL`, `Agenda`, `Perlu Review`, `Revisi`, `Disetujui`).
- **Numbers & dates:** Tabular numerals via `JetBrains Mono` for NIMs, ratios (`14 / 16 hr`), counts, and Indonesian short dates (`30 Des 2026`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Drawer** → `@components/drawer.html` — `drawer-right`
- **Modal** → `@components/modal.html` — `modal-alert`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`

## Interaction & Overlay

- **Right-side slide-over drawer:** Wajib digunakan untuk semua alur aksi (buat, ubah, kelola kelompok, review, pengaturan, dan pratinjau diff API). Tinggi penuh viewport (`min-h-screen`), latar putih (`#FFFFFF`), border kiri `1px solid #E4E4E7`, backdrop redup `#18181B` opasitas 20%, header lengket dengan tombol tutup `×`, isi dapat digulir, dan footer lengket dengan border atas hairline `1px`.
- **Centered modal (hanya konfirmasi):** Dibatasi ketat untuk dialog konfirmasi singkat atas aksi destruktif atau tidak dapat dibatalkan (teks peringatan singkat + tombol Batal / Konfirmasi, lebar maks `440px`, sudut membulat `12px`, border `1px solid #E4E4E7`). Dilarang menaruh formulir multi-kolom di dalam modal terpusat.
- **Command palette (`Cari cepat... ⌘K`):** Tetap berupa kotak spotlight ringkas di sepertiga atas layar.

## Do's and Don'ts

- **Do** keep the interface strictly in light mode (`#FFFFFF` canvas, `#FAFAFA` sidebar).
- **Do** use single-initial zinc square boxes (`bg-surface-subtle text-on-surface`) for user and student avatars.
- **Do** enforce `tabular-nums` on every number, ratio, date, and count.
- **Do** route every create, edit, review, settings, and API diff flow into a right-side slide-over drawer.
- **Don't** place multi-field forms inside centered modals; reserve centered modals strictly for short destructive/irreversible confirmations.
- **Don't** use neon gradients, glassmorphism, `backdrop-blur`, or heavy drop shadows.
- **Don't** add decorative charts, sparklines, welcome banners, or stock photo avatars.
- **Don't** use emojis anywhere in the UI.
