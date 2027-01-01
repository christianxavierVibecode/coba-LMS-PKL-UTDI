# Implementation Plan — LMS PKL Multi-Sekolah, Fokus Track Belajar

Status: Draft rencana, belum ada implementasi kode.
Tanggal: 2027-01-01
Lingkup: Refactor schema database dan penyederhanaan fitur aplikasi LMS Nesaga Learning Community menjadi LMS pembelajaran PKL multi-sekolah dengan fitur utama Track Belajar.

## 1. Tujuan

1. Mengubah schema database aplikasi dari model satu sekolah (`bigint` identity, `tingkat`, `tahun_ajaran`, `kelas_instance`, `keanggotaan`) menjadi model multi-sekolah dan multi-jurusan yang mengikuti struktur SQL referensi (`schools`, `majors`, `users`, `student_profiles`, `sessions`, `oauth_accounts`, `password_reset_otps`, `audit_logs`, dan tabel PKL pendukung).
2. Menghapus fitur LMS lama yang tidak dibutuhkan.
3. Mempertahankan autentikasi dan RBAC server-side.
4. Menyisakan fitur Track Belajar dalam dua kemampuan: manajemen (buat, ubah, urutkan, publikasi, hapus) dan lihat (baca track yang dipublikasikan sesuai sekolah/jurusan).

## 2. Keputusan Scope

### 2.1 Fitur yang dipertahankan

| Area                      | Fitur                                                                                    | Peran                                              |
| ------------------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Auth                      | Login email + password, logout, session cookie, session validation                       | Semua pengguna                                     |
| Auth                      | Lupa/reset password berbasis OTP jika email tersedia                                     | Semua pengguna                                     |
| Auth                      | Google OAuth opsional jika env terisi                                                    | Semua pengguna                                     |
| RBAC                      | Pembatasan route dan aksi berdasarkan `user_role` serta sekolah pengguna                 | Server-side di `hooks.server.ts` dan service layer |
| Track Belajar — manajemen | CRUD Track, Phase, Sub-Phase, Materi; reorder; publish/unpublish; filter sekolah/jurusan | ADMIN, MENTOR                                      |
| Track Belajar — lihat     | Daftar track terpublikasi dan halaman baca track/materi                                  | SISWA, publik untuk track terpublikasi             |
| Master data pendukung     | CRUD minimal `schools`, `majors`, dan manajemen user                                     | ADMIN                                              |
| Lampiran materi           | Upload file materi ke storage lokal                                                      | ADMIN, MENTOR                                      |

Catatan: `schools`, `majors`, dan user management dianggap fitur pendukung wajib, bukan fitur LMS tambahan, karena Track Belajar tidak bisa berjalan di multi-sekolah tanpa data sekolah, jurusan, dan akun.

### 2.2 Fitur yang dihapus

- Presensi/attendance, token QR, scan QR, presensi manual.
- Pertemuan/kelas, jadwal, kelas instance, tahun ajaran, tingkat, angkatan, rombel, keanggotaan.
- Tugas/submission dan penilaian tugas.
- Quiz, bank soal, attempt quiz.
- Gamifikasi: point log, point config, streak, badge, badge type, avatar.
- Notifikasi dan notification bell.
- Pengaturan email admin, email outbox, verifikasi email terpisah, konfigurasi sistem email.
- Dashboard statistik sistem, monitoring kesehatan siswa, laporan, arsip, rekap kurikulum guru.
- Role GURU dan seluruh route `/guru`.
- Halaman audit log UI (tabel `audit_logs` tetap ada sesuai schema referensi, tetapi tidak menjadi fitur yang ditampilkan).
- Driver storage Supabase/Cloudflare R2; cukup storage lokal untuk lampiran materi.

### 2.3 Peran RBAC target

Mengikuti enum referensi `user_role`: `ADMIN`, `MENTOR`, `SISWA`.

- `ADMIN`: mengelola sekolah, jurusan, user, dan seluruh Track Belajar. ADMIN dengan `school_id` kosong berperan sebagai platform admin; ADMIN dengan `school_id` terisi terbatas pada sekolahnya.
- `MENTOR`: membuat dan mengelola Track Belajar pada sekolah/jurusan yang ditugaskan. Tidak boleh mengelola user atau sekolah.
- `SISWA`: hanya melihat Track Belajar terpublikasi sesuai `schools` dan `majors` pada `student_profiles`. Tidak boleh mengakses route manajemen.

### 2.4 Perubahan autentikasi

- Login berubah dari `username` menjadi `email` sesuai kolom `users.email`. Field `username` dihapus.
- Profil pengguna memakai `nama` (bukan `fullName`), `nim` opsional, `is_active`, `must_change_password`.
- Session memakai tabel `sessions` dengan `id text`, `user_id uuid`, `expires_at`. Atribut session lama (`ua_is_mobile`, `remember_me`) dihapus dari schema; durasi cookie ditentukan di aplikasi tanpa bergantung kolom tambahan.
- Lucia adapter diarahkan ke tabel `users` dan `sessions` dengan ID UUID string.
- `audit_logs` dipertahankan untuk mencatat aksi autentikasi dan perubahan Track Belajar dengan kolom `actor_id`, `action`, `target_entity`, `target_id`, `metadata`.

## 3. Target Schema Database

### 3.1 Tabel referensi yang diadopsi

Mengikuti SQL referensi:

1. `users` — UUID PK, email unik, password_hash nullable, nama, role enum `user_role`, nim unik nullable, is_active, must_change_password, created_at.
2. `sessions` — id text PK, user_id UUID, expires_at.
3. `oauth_accounts` — composite PK provider + provider_user_id, user_id UUID.
4. `password_reset_otps` — OTP reset password, attempts, expires_at, used_at.
5. `schools` — UUID PK, nama, npsn unik nullable, kota, created_at.
6. `majors` — UUID PK, kode, nama, is_active.
7. `student_profiles` — UUID PK, user_id unik, sekolah_id, major_id nullable, kelas, jenis_kelamin enum, nisn unik nullable.
8. `audit_logs` — UUID PK, actor_id nullable, action, target_entity, target_id, metadata jsonb, created_at.
9. `school_batches` — batch PKL per sekolah (dormant, belum dipakai UI).
10. `pkl_placements` — penempatan siswa pada batch (dormant).
11. `student_notes` — catatan siswa pada placement (dormant).

Keputusan: ketiga tabel PKL terakhir tetap dibuat agar schema mengikuti referensi dan siap dipakai modul PKL berikutnya, tetapi tidak memiliki route, UI, service, atau menu pada rilis ini. Jika ingin schema benar-benar minimal, ketiganya dapat ditunda tanpa memengaruhi Track Belajar.

### 3.2 Ekstensi wajib untuk multi-sekolah

Schema referensi belum memodelkan sekolah pada `users`, `majors`, dan Track Belajar. Tambahan yang direncanakan:

- `users.school_id uuid nullable FK ke schools(id) ON DELETE restrict` untuk ADMIN dan MENTOR. SISWA memakai `student_profiles.sekolah_id`.
- `majors.school_id uuid not null FK ke schools(id) ON DELETE restrict`, dengan unique `(school_id, kode)` dan index `(school_id)`. Ini menggantikan asumsi `majors` global agar jurusan benar-benar berada di bawah sekolah.
- Kolom `created_by uuid nullable` pada tabel track yang merujuk `users(id) ON DELETE set null`.

### 3.3 Tabel Track Belajar baru

Semua memakai UUID `gen_random_uuid()`, timestamp with time zone, dan penamaan plural snake_case mengikuti schema referensi.

- `curriculum_tracks`
  - `id uuid PK`
  - `school_id uuid not null FK schools ON DELETE restrict`
  - `major_id uuid nullable FK majors ON DELETE restrict` (null = track tingkat sekolah)
  - `title text not null`
  - `description text`
  - `is_published boolean default false not null`
  - `created_by uuid nullable FK users ON DELETE set null`
  - `created_at`, `updated_at`
  - Index: `(school_id, major_id)`, `(is_published)`, `(created_by)`
- `phases`
  - `id uuid PK`
  - `track_id uuid not null FK curriculum_tracks ON DELETE cascade`
  - `title`, `description`, `sort_order integer not null`
  - `created_at`, `updated_at`
  - Unique `(track_id, sort_order)`, index `(track_id)`
- `sub_phases`
  - `id uuid PK`
  - `phase_id uuid not null FK phases ON DELETE cascade`
  - `title`, `description`, `sort_order integer not null`
  - `created_at`, `updated_at`
  - Unique `(phase_id, sort_order)`, index `(phase_id)`
- `materials`
  - `id uuid PK`
  - `sub_phase_id uuid not null FK sub_phases ON DELETE cascade`
  - `title text not null`
  - `content text` (rich text)
  - `attachments jsonb default []` berisi nama, url, ukuran
  - `video_recommendations jsonb default []`
  - `sort_order integer not null`
  - `created_at`, `updated_at`
  - Unique `(sub_phase_id, sort_order)`, index `(sub_phase_id)`

Tabel lama yang dihapus total: `user`, `session`, `curriculum_track`, `phase`, `sub_phase`, `materi`, `quiz`, `quiz_question`, `materi_completion`, `tahun_ajaran`, `tingkat`, `master_angkatan`, `master_rombel`, `kelas_instance`, `keanggotaan`, `mentor_assignment`, `phase`, `sub_phase`, `pertemuan`, `attendance`, `attendance_token`, `task`, `submission`, `quiz_attempt`, `point_config`, `point_log`, `streak_counter`, `badge`, `badge_type`, `avatar`, `activity_type`, `room`, `notification`, `system_email_config`, `email_outbox`, `email_verification_code`, `password_reset_token`, `advisor_note`, `pending_registration`, dan tabel lama lain yang tidak ada di target.

### 3.4 Perbaikan integritas dari review SQL referensi

- Tambahkan index pada seluruh FK yang belum diindex: `sessions.user_id`, `oauth_accounts.user_id`, `password_reset_otps.user_id`, `student_profiles.user_id`, `student_profiles.sekolah_id`, `student_profiles.major_id`, `pkl_placements.student_id`, `pkl_placements.batch_id` (sudah ada), `student_notes.placement_id`, `student_notes.author_id`, `audit_logs.actor_id`, `audit_logs.created_at`.
- Tambahkan aturan bisnis opsional: unique placement aktif per siswa per batch jika modul PKL diaktifkan.
- Pertimbangkan email case-insensitive dengan unique index `lower(email)` atau normalisasi lowercase di service.
- Pastikan `password_hash` nullable hanya untuk akun OAuth; login password menolak hash kosong.
- Enum nilai tetap sesuai referensi: `batch_status`, `jenis_kelamin`, `placement_status`, `user_role`.

### 3.5 ERD ringkas

```text
schools 1---N majors
schools 1---N curriculum_tracks N---0..1 majors
schools 1---N student_profiles N---0..1 majors
users 1---1 student_profiles
users 1---N sessions
users 1---N oauth_accounts
users 1---N curriculum_tracks (created_by)
curriculum_tracks 1---N phases 1---N sub_phases 1---N materials
schools 1---N school_batches 1---N pkl_placements N---1 student_profiles
pkl_placements 1---N student_notes
users 1---N audit_logs (actor)
users 1---N password_reset_otps
```

## 4. Strategi Migrasi Database

### 4.1 Pilihan migrasi

Karena perubahan menyentuh nama tabel, tipe primary key, enum, dan penghapusan banyak tabel, migrasi otomatis Drizzle tidak cukup. Rencanakan dua jalur:

- **Jalur A — reset schema untuk data seed/development (disarankan saat ini).**
  1. Backup database lokal dan remote.
  2. Hapus seluruh tabel lama melalui migrasi baru atau reset database kosong.
  3. Buat baseline migration baru sesuai schema target.
  4. Jalankan seed baru berisi sekolah contoh, jurusan contoh, user ADMIN/MENTOR/SISWA, dan 1 Track Belajar contoh.
- **Jalur B — preservasi konten yang sudah ada.**
  1. Backup penuh.
  2. Buat tabel target baru.
  3. Script migrasi memindahkan user lama ke `users` (username diganti email, `fullName` ke `nama`, role uppercase), track/fase/sub-fase/materi lama ke tabel baru dengan UUID baru, dan menetapkan sekolah/jurusan default.
  4. Verifikasi jumlah baris dan relasi.
  5. Drop tabel lama setelah verifikasi.

Rekomendasi: Jalur A karena data saat ini masih berupa data seed, kecuali ada konten materi production yang wajib dipertahankan. Jangan mencampur schema lama dan baru dalam satu database tanpa langkah verifikasi.

### 4.2 Urutan migrasi teknis

1. Tulis ulang modul schema Drizzle:
   - `schema/auth.ts` → users, sessions, oauth_accounts, password_reset_otps.
   - `schema/academic.ts` → schools, majors, student_profiles.
   - `schema/curriculum.ts` → curriculum_tracks, phases, sub_phases, materials.
   - `schema/system.ts` → audit_logs.
   - `schema/pkl.ts` → school_batches, pkl_placements, student_notes (dormant).
2. Hapus modul schema lama yang tidak terpakai: task, gamification, notification, dan sisa academic lama.
3. Buat migration SQL baru, lalu verifikasi dengan `drizzle-kit check` dan apply ke Postgres lokal `127.0.0.1:5433/nlc_prod`.
4. Update `drizzle.config.ts` hanya jika path schema berubah.
5. Update seed script agar memakai tabel baru dan data multi-sekolah.

## 5. Rencana Perubahan Aplikasi

### 5.1 Auth dan RBAC

- Ubah `src/lib/server/auth/lucia.ts` ke tabel `users`/`sessions` dan atribut user baru (`nama`, `role` enum uppercase, `school_id`).
- Ubah `src/lib/server/auth/gatekeeper.ts`:
  - Login berdasarkan email.
  - Role mapping ke prefix route: ADMIN → `/admin`, MENTOR → `/mentor`, SISWA → `/siswa`.
  - Validasi sekolah: user dengan `school_id` hanya boleh mengakses data sekolahnya.
  - Hapus konsep GURU.
- Ubah `src/hooks.server.ts` agar policy RBAC mengikuti role baru dan tidak lagi melindungi route yang dihapus.
- Putuskan apakah Google OAuth dipertahankan; jika ya, sesuaikan callback dan penyimpanan `oauth_accounts`. Jika tidak, hapus route Google dan variabel env terkait dari alur aplikasi.
- Hapus session attributes `uaIsMobile`/`rememberMe` dan update pemanggil `lucia.createSession`.

### 5.2 Route yang dipertahankan/dibuat

```text
src/routes/(auth)/login
src/routes/(auth)/logout
src/routes/(auth)/forgot-password        (opsional, OTP)
src/routes/(auth)/reset-password         (opsional, OTP)
src/routes/(auth)/login/google/...       (opsional)

src/routes/(admin)/admin/+layout...
src/routes/(admin)/admin/+page...        → redirect ke /admin/tracks
src/routes/(admin)/admin/tracks/...      → daftar + manajemen track
src/routes/(admin)/admin/schools/...     → master sekolah
src/routes/(admin)/admin/majors/...      → master jurusan
src/routes/(admin)/admin/users/...       → manajemen user + role

src/routes/(mentor)/mentor/+layout...
src/routes/(mentor)/mentor/+page...      → redirect ke /mentor/tracks
src/routes/(mentor)/mentor/tracks/...    → manajemen track sesuai sekolah/jurusan

src/routes/(siswa)/siswa/+layout...
src/routes/(siswa)/siswa/+page...        → redirect ke /siswa/tracks
src/routes/(siswa)/siswa/tracks/...      → lihat daftar dan isi track terpublikasi

src/routes/(public)/tracks/...           → lihat track terpublikasi (read-only)
src/routes/(public)/materi/...           → redirect/alias ke halaman track publik
```

Route yang dihapus seluruhnya: `/guru/**`, `/mentor/pertemuan/**`, `/mentor/presensi/**`, `/mentor/tugas/**`, `/mentor/siswa/**`, `/mentor/progress/**`, `/mentor/jadwal/**`, `/siswa/pertemuan/**`, `/siswa/tugas/**`, `/siswa/quiz/**`, `/siswa/progress/**`, `/siswa/arsip/**`, `/siswa/badges/**`, `/siswa/badge/**`, `/admin/kelas/**`, `/admin/tahun-ajaran/**`, `/admin/master/**`, `/admin/konfigurasi/**`, `/admin/email/**`, `/admin/audit-logs/**`, dan semua `/api/attendance/**`, `/api/notifications/**`, `/api/youtube/**`, `/api/mentor/kurikulum/reorder/**` diganti endpoint reorder baru untuk track.

### 5.3 Halaman Track Belajar

Manajemen (ADMIN/MENTOR):

- Daftar track dengan filter sekolah, jurusan, status publish, pencarian, pagination.
- Form create/edit track: sekolah (terkunci untuk MENTOR), jurusan opsional, judul, deskripsi, status publish.
- Detail track: accordion/daftar Phase → Sub-Phase → Materi.
- CRUD Phase/Sub-Phase/Materi, reorder via endpoint baru, upload/delete lampiran materi.
- Hapus track dengan `ConfirmModal`.

Lihat (SISWA/publik):

- Daftar track terpublikasi, difilter otomatis berdasarkan sekolah dan jurusan siswa.
- Halaman baca track: Phase, Sub-Phase, Materi, konten rich text, lampiran, rekomendasi video.
- Tidak ada tombol edit, tidak ada progress/completion/quiz.
- Nomenklatur student-facing memakai istilah "Track Pembelajaran" sesuai aturan UI project; istilah internal dokumen "Track Belajar".

### 5.4 Service dan komponen

- Buat service baru `curriculum-track.service.ts` dengan query terisolasi per sekolah dan user:
  - list tracks, get detail, create/update/delete, publish/unpublish, reorder, CRUD materi.
  - Semua operasi mengecek role dan `school_id` user.
  - Hindari N+1; batch query dengan `Promise.all`.
- Servis lama yang dihapus: attendance, task, quiz, progress, monitoring, gamification, notification, email, audit UI, user-session, dan servis terkait kelas.
- `AuditLogService` disederhanakan mengikuti kolom `audit_logs` baru atau dihapus jika tidak ada UI.
- Komponen UI yang dipertahankan: `AppShell` (disederhanakan), `PageHeaderCard`, `StatCard` secukupnya, `FilterBar`, `FormDrawer`, `ConfirmModal`, `CustomSelect`, `TextInput`, `TextArea`, `ToggleSwitch`, `PaginationFooter`, `EmptyState`, `ToastContainer`, `TiptapEditor`.
- Komponen yang dihapus: chart, `NotificationBell`, `ProfileView` jika tidak dipakai, dan komponen khusus fitur yang dihapus.

### 5.5 Storage lampiran

- Hapus cabang Supabase Storage dan Cloudflare R2 dari `src/lib/server/storage/r2.ts`.
- Simpan lampiran hanya di `uploads/materials` atau `UPLOADS_DIR` dengan route penyajian file yang sudah ada.
- Pastikan path statis dan volume Docker konsisten; perbaiki statistik ganda local/static uploads atau hapus statistik storage dari dashboard yang dihapus.

## 6. Tahapan Implementasi

### Phase 0 — Konfirmasi dan Backup

- Konfirmasi keputusan: lokasi tabel PKL dormant, field `users.school_id`, `majors.school_id`, dan nasib data lama.
- Backup database lokal dan remote.
- Catat daftar env yang masih diperlukan (`DATABASE_URL`, `PUBLIC_APP_URL`, `EMAIL_SECRET` jika OTP email, Google OAuth opsional).

### Phase 1 — Schema dan Migration

- Tulis ulang schema Drizzle target.
- Buat migration baseline/jalur preservasi.
- Update seed multi-sekolah: 2 sekolah, beberapa jurusan, user ADMIN/MENTOR/SISWA, 1 track contoh.
- Verifikasi tabel, FK, enum, index, dan seed di Postgres lokal.

### Phase 2 — Auth dan RBAC

- Adaptasi Lucia dan gatekeeper ke schema baru.
- Hapus role GURU dan route terkait.
- Test login/logout/session, akses ditolak lintas role dan lintas sekolah.

### Phase 3 — Track Belajar Manajemen

- Service CRUD track, phase, sub-phase, materi, reorder, publish.
- Route dan UI ADMIN/MENTOR.
- Upload lampiran lokal dan validasi file.
- Audit log minimal untuk aksi track jika dipertahankan.

### Phase 4 — Track Belajar Lihat

- Route dan UI SISWA serta publik.
- Filter sekolah/jurusan untuk siswa.
- Pastikan hanya track `is_published=true` yang dapat diakses siswa/publik.

### Phase 5 — Pembersihan

- Hapus route, service, komponen, schema, dan dependensi fitur lama.
- Hapus dependensi yang tidak terpakai: QR, Excel/PDF export, library quiz, dsb.
- Bersihkan menu navigasi dan teks UI lama.
- Update `CONTEXT.md` dan dokumentasi arsitektur.

### Phase 6 — Verifikasi

- `npm run check`, lint, dan build.
- Test migrasi dari database kosong.
- Test RBAC: ADMIN, MENTOR, SISWA, tamu, user sekolah lain.
- Test CRUD track, reorder, publish, lampiran, dan tampilan siswa.
- Test route lama mengembalikan 404/redirect yang benar.
- Performance check query track terhadap Postgres lokal.

## 7. Acceptance Criteria

1. Database baru hanya memuat schema target; tidak ada FK/tabel lama yang tersisa kecuali tabel referensi yang direncanakan.
2. Semua tabel memakai UUID untuk entitas utama dan `users.role` memakai enum `user_role` uppercase.
3. Sekolah dan jurusan terisolasi: user sekolah A tidak dapat melihat/mengubah track sekolah B.
4. Hanya ada tiga role aktif: ADMIN, MENTOR, SISWA.
5. Fitur Track Belajar manajemen berfungsi untuk ADMIN dan MENTOR; fitur lihat berfungsi untuk SISWA dan publik hanya untuk track terpublikasi.
6. Seluruh route fitur lama sudah dihapus dan tidak ada tautan navigasi yang mengarah ke sana.
7. Auth tetap berjalan dengan email/password, session cookie, logout, dan proteksi route server-side.
8. Seed menghasilkan data siap uji multi-sekolah dan multi-jurusan.

## 8. Risiko dan Hal yang Perlu Dikonfirmasi

- **Data lama:** apakah konten `curriculum_track`/`materi` yang sudah ada perlu dipindahkan atau cukup reset karena masih seed? Default rencana: reset.
- **Tabel PKL dormant:** apakah `school_batches`, `pkl_placements`, `student_notes` tetap dibuat sekarang atau ditunda? Default rencana: dibuat, tanpa UI.
- **Role GURU:** dihapus karena tidak ada di enum referensi. Jika guru tetap dibutuhkan, enum referensi harus diubah sejak awal.
- **Majors per sekolah:** referensi membuat `majors` global. Rencana menambahkan `school_id` pada `majors` agar jurusan melekat ke sekolah; perlu konfirmasi jika jurusan boleh dipakai lintas sekolah.
- **Login:** berubah dari username ke email. Pastikan semua user memiliki email unik dan tidak ada yang bergantung pada username lama.
- **Google OAuth dan reset password:** dipertahankan hanya jika masih dibutuhkan; jika tidak, dapat dihapus untuk mengurangi scope.
- **Email/SMTP:** jika reset password OTP dipertahankan, perlu keputusan apakah konfigurasi SMTP kembali via env atau tetap tanpa UI admin.
- **Storage:** keputusan menggunakan storage lokal saja; jika kelak butuh object storage, driver dapat ditambahkan kembali sebagai fase terpisah.
