# Plan 1 — Track Global, Peran Admin/Mentor, Log Sistem, dan Anggota

Status: Draft untuk review. Belum ada kode aplikasi yang diubah.
Tanggal: 2027-01-01
Dasar: keputusan meeting, `CONTEXT.md`, `.agents/DESIGN.md`, schema Drizzle, seed, route groups, auth, dan service yang ada.
Catatan: Plan 2 membahas REST API JWT. Plan 1 tidak mencakup endpoint API baru.

## 1. Keputusan yang diikuti

1. Track dan materi tidak lagi terikat pada sekolah atau jurusan. Track menjadi global dan dapat dibaca publik apabila diterbitkan.
2. Fitur sekolah dan jurusan dihapus dari alur aplikasi, filter, form, penyimpanan relasi track, dan seed.
3. Peran `SISWA` dihapus. Hanya `ADMIN` dan `MENTOR` yang ada.
4. ADMIN mengelola anggota (CRUD user) dan memiliki halaman log sistem.
5. MENTOR melakukan CRUD track beserta fase, sub-fase, dan materi.
6. REST API adalah pekerjaan terpisah di Plan 2. Plan 1 hanya menyiapkan model global dan otorisasi yang dipakai API tersebut.

## 2. Kondisi project saat ini

- `user_role` masih memakai `['ADMIN', 'MENTOR', 'SISWA']`.
- `users` masih memiliki `school_id` dan `nim`; `student_profiles` masih ada.
- `curriculum_tracks` masih memiliki `school_id` dan `major_id`.
- `schools`, `majors`, `student_profiles`, `school_batches`, `pkl_placements`, dan `student_notes` ada di schema, tetapi PKL dan profil siswa belum dipakai UI.
- `TrackService` masih menyaring track berdasarkan sekolah/jurusan dan memeriksa peran SISWA untuk publikasi.
- Halaman `/admin/tracks`, `/admin/schools`, dan `/admin/majors` masih ada. `/admin/tracks` duplikat dengan `/mentor/tracks`.
- Halaman pengguna ADMIN masih menampilkan dan menerima SISWA serta data sekolah/jurusan/NIM/NISN/kelas.
- `audit_logs` tersedia dan beberapa aksi sudah menulis log, tetapi belum ada UI log. Aksi fase, sub-fase, dan materi belum tercatat audit.
- `seed.ts` masih membuat sekolah, jurusan, siswa, dan profil siswa. File `.agents/lms_track_seeders.json` memang sudah menyiapkan track global dengan `school_id` dan `major_id` null, tetapi tipisasi seed dan proses insert belum disesuaikan.
- Belum ada dependency JWT di `package.json`. Plan 2 akan menambahkan pustaka JWT.

## 3. Lingkup

### Diusulkan

- Menaikkan model track menjadi global: tanpa sekolah dan jurusan.
- Menghapus peran SISWA dari autentikasi, validasi, tipe, seed, UI, dan skema.
- Menghapus halaman dan layanan sekolah/jurusan.
- Menyatukan pengelolaan track pada MENTOR.
- Menambah halaman log sistem read-only untuk ADMIN.
- Menyederhanakan CRUD anggota ADMIN menjadi ADMIN/MENTOR saja.
- Menambahkan audit untuk aksi track, fase, sub-fase, materi, login/logout, dan anggota.
- Memperbarui seed dan data existing agar konsisten dengan track global.

### Boleh di luar lingkup

- Endpoint REST API write (itu Plan 2 dan tetap read-only untuk konsumen eksternal).
- Fitur absensi siswa. Karena peran SISWA dihapus, rencana absensi lama tidak dilanjutkan.
- Fitur sekolah/jurusan baru, multi-sekolah, atau penataan ulang tenant.
- Penghapusan permanen user; nonaktifkan akun dipakai agar audit dan sesi tetap terkendali.
- Manajemen track oleh ADMIN. ADMIN tidak membuat/publikasi/menghapus track di versi ini.
- Refresh token, SSO, atau perubahan metode autentikasi web.
- Integrasi aplikasi konsumen API.

## 4. Model data dan migrasi

### 4.1 Target skema

`users`:

- `id`, `email`, `password_hash`, `nama`, `role`, `is_active`, `must_change_password`, `created_at`.
- `role` hanya `ADMIN` atau `MENTOR`.
- Menghapus `school_id` dan `nim`.

`curriculum_tracks`:

- `id`, `title`, `description`, `is_published`, `created_by`, `created_at`, `updated_at`.
- Menghapus `school_id` dan `major_id`.
- `created_by` tetap dipakai untuk kepemilikan dan pemeriksaan draft.

`phases`, `sub_phases`, `materials`:

- Tidak berubah struktur. Materi tetap terhubung melalui fase/sub-fase ke track.

Dihapus:

- `schools`, `majors`, `student_profiles`, `school_batches`, `pkl_placements`, `student_notes`.
- Kolom `users.school_id`, `users.nim`, `curriculum_tracks.school_id`, `curriculum_tracks.major_id`.

Ditambahkan pada `audit_logs`:

- `actor_name_snapshot` TEXT NULL.
- `actor_email_snapshot` TEXT NULL.
- Index `(created_at DESC)`, `(action)`, dan `(target_entity, target_id)`.
- Audit append-only. Tidak ada UI hapus/edit log.

`sessions`, `oauth_accounts`, dan `password_reset_otps` tidak dipakai oleh fitur ini. Tabel ini dapat dipertahankan agar perubahan skema tidak luas; keputusan pemangkasan dapat dilakukan dalam pekerjaan terpisah.

### 4.2 Pendekatan dua fase

Fase 1: perilaku dan data.

- Hapus filter dan form sekolah/jurusan di UI dan service.
- Set `curriculum_tracks.school_id` dan `major_id` menjadi null untuk semua track.
- Set `users.school_id` menjadi null untuk semua user karena tidak ada skoping sekolah.
- Hapus/nonaktifkan akun SISWA sesuai keputusan data di bawah.
- Tambahkan kolom snapshot audit dan index.
- Perbarui seed dan tipe seeder.
- Abaikan kolom sekolah/jurusan yang masih ada di database, tetapi jangan digunakan oleh aplikasi.

Fase 2: pembersihan skema setelah verifikasi dan jendela rilis.

- Recreate enum peran tanpa `SISWA`.
- Drop kolom yang tidak diperlukan.
- Drop tabel yang tidak diperlukan dalam urutan foreign key yang aman.
- Perbarui tipe TypeScript, seed, dan relation.
- Verifikasi tidak ada referensi tersisa.

Dua fase ini mengurangi risiko migrasi besar sekaligus. Fase 1 dapat diluncurkan lebih dulu; Fase 2 setelah `npm run check`, build, dan uji data lulus.

### 4.3 Migrasi data

1. Backup database dan catat ukuran tabel kritis.
2. Ekspor data SISWA: user, profil siswa, penempatan PKL, catatan siswa, dan log audit terkait. Simpan ke file arsip di luar repositori.
3. Backfill snapshot audit: gabungkan `audit_logs.actor_id` dengan `users` sebelum akun SISWA dihapus, lalu isi `actor_name_snapshot` dan `actor_email_snapshot`.
4. Tangani akun SISWA:
   - default: arsipkan data, lalu hapus user SISWA. Kascade menghapus profil, sesi, penempatan, dan catatan terkait.
   - jika retensi data wajib: pindahkan ke tabel arsip terpisah dalam pekerjaan terpisah; jangan mempertahankan peran SISWA di aplikasi.
5. Ubah peran SISWA lain yang tidak terhapus menjadi tidak valid; karena enum baru hanya mengizinkan ADMIN/MENTOR, tidak boleh ada baris SISWA setelah migrasi.
6. Ekspor pemetaan track–sekolah–jurusan sebelum drop, jika diperlukan untuk arsip.
7. Set `curriculum_tracks.school_id` dan `major_id` menjadi null.
8. Set `users.school_id` menjadi null.
9. Tentukan pemilik track untuk track yang dibuat ADMIN. Karena MENTOR hanya dapat mengubah track miliknya, alokasikan track lama ke MENTOR yang ditunjuk, atau buat MENTOR awal dan pindahkan kepemilikan. Catatan daftar perubahan.
10. Ubah enum peran:
    - buat tipe enum baru `ADMIN`, `MENTOR`;
    - ubah tipe kolom `users.role` ke enum baru dengan cast eksplisit;
    - hapus enum lama;
    - pastikan tidak ada nilai `SISWA` tersisa.
11. Drop kolom dan tabel dalam urutan aman: `student_notes`, `pkl_placements`, `school_batches`, `student_profiles`, lalu kolom track/user, lalu `schools` dan `majors`. Gunakan `CASCADE` hanya setelah memastikan tidak ada dependensi lain.
12. Verifikasi: hitung baris peran, pastikan tidak ada SISWA, periksa orphan FK, jalankan query sampel track/phase/materi, lalu jalankan aplikasi dan test.

### 4.4 Seed

- Hanya membuat satu ADMIN dan satu atau beberapa MENTOR.
- Tidak membuat sekolah, jurusan, siswa, profil siswa, atau data PKL.
- Track dibuat dengan `school_id = null`, `major_id = null`, dan `created_by` MENTOR yang ditunjuk.
- `.agents/lms_track_seeders.json` dibersihkan dari bidang sekolah/jurusan atau dibiarkan nullable dengan catatan jelas; tipisasi seed harus cocok dengan skema akhir.
- Login seed: admin dan mentor dengan password yang sama seperti kebiasaan lama, tetapi ditampilkan secara eksplisit dan diingatkan untuk diganti di produksi.

## 5. Autentikasi dan otorisasi

- Peran valid: `ADMIN`, `MENTOR`.
- `ADMIN`: akses `/admin/users`, `/admin/logs`, dan profil. Tidak ada CRUD track.
- `MENTOR`: akses `/mentor/tracks` dan detail track. Hanya track yang `created_by` miliknya yang dapat diedit, dipublikasikan, atau dihapus.
- Track publik: track `is_published = true` dapat dibaca siapa saja di halaman web. Draft tidak dapat diakses publik; hanya pemilik atau ADMIN untuk keperluan operasional/API.
- Login: `AuthGatekeeper.getRoleDefaultPath` mengarah ADMIN ke `/admin/users` dan MENTOR ke `/mentor/tracks`.
- `Actor` hanya memuat `id` dan `role`. Jika nanti perlu konteks tambahan, tambahkan eksplisit; jangan kembali ke skoping sekolah.
- Audit log hanya ADMIN. Log tidak dapat diedit atau dihapus dari UI.
- Nonaktifkan user: set `is_active = false`, hapus sesi Lucia miliknya, dan tulis `USER_DEACTIVATE`. Nonaktifkan user terakhir ADMIN dan self-deactivation ditolak.
- Nonaktifkan mentor tidak otomatis mengubah kepemilikan track; track tetap miliknya, tetapi user tidak dapat login. Jika perlu transfer kepemilikan, buat aksi ADMIN terpisah di luar lingkup ini.
- Password di-hash bcrypt, tidak pernah ditulis audit, dan tidak dikembalikan oleh API/UI.

## 6. User flow

### 6.1 ADMIN

1. ADMIN login dan diarahkan ke `/admin/users`.
2. Halaman anggota menampilkan ringkasan, pencarian nama/email, filter peran, status, dan pagination.
3. ADMIN membuka drawer "Tambah pengguna": email, nama, peran ADMIN/MENTOR, password, status aktif. Simpan → audit `USER_CREATE`.
4. ADMIN membuka drawer "Edit pengguna": nama, peran, password baru opsional, status aktif. Email tidak diubah. Simpan → audit `USER_UPDATE`.
5. ADMIN menonaktifkan akun melalui `ConfirmModal`: sistem menonaktifkan, menghapus sesi, dan menulis `USER_DEACTIVATE`. Penyetelkan dengan mengubah toggle menjadi aktif → `USER_REACTIVATE`.
6. ADMIN membuka "Log Sistem": filter rentang tanggal, aksi, entitas target, pencarian pelaku, dan pagination. Tabel menampilkan waktu, pelaku, aksi, entitas, dan ID target.
7. ADMIN membuka detail log untuk melihat metadata JSON/ringkas. Log read-only.
8. ADMIN tidak memiliki menu atau rute CRUD track. Akses langsung ke `/admin/tracks` harus redirect atau 404 setelah rute dihapus.

### 6.2 MENTOR

1. MENTOR login dan diarahkan ke `/mentor/tracks`.
2. Daftar menampilkan track milik MENTOR saja, status publik/draft, judul, dan deskripsi. Tidak ada filter sekolah/jurusan.
3. MENTOR membuat track melalui drawer: judul, deskripsi, status publik. Track dibuat dengan `created_by` MENTOR dan status draft.
4. MENTOR membuka detail track dan mengelola fase, sub-fase, dan materi. Setiap level punya tombol tambah, edit, hapus, dan urutan.
5. MENTOR mengubah judul/deskripsi track, mengubah status publik, atau menghapus track. Hapus memakai `ConfirmModal`.
6. MENTOR hanya melihat dan mengubah track miliknya. Aksi atas track milik orang lain harus gagal 403 dan tidak menampilkan data.
7. Publik membuka `/tracks` dan `/tracks/[id]` untuk track terbitan. Tidak ada keterikatan sekolah/jurusan.

### 6.3 Publik dan akses tamu

- Halaman daftar track dan detail track publik tetap dapat dibuka tanpa login bila track terbitan.
- Halaman pengelolaan memerlukan login dan peran yang tepat.
- Login peran tidak valid/SISWA lama ditolak atau dialihkan ke login; setelah migrasi tidak ada akun SISWA.

## 7. UI, rute, dan komponen

### 7.1 Navigasi

- `AppShell.svelte`:
  - ADMIN: grup "Manajemen" dengan "Anggota" (`/admin/users`) dan "Log Sistem" (`/admin/logs`), lalu "Profil Saya". Hapus menu Sekolah, Jurusan, dan Track Belajar.
  - MENTOR: "Track Belajar" (`/mentor/tracks`) dan "Profil Saya".
  - Hapus cabang SISWA dan label peran SISWA.
  - Bottom nav mobile mengikuti daftar yang sama; dua item untuk peran ini tetap nyaman.
- `/admin` redirect ke `/admin/users` atau menjadi dashboard sederhana dengan tautan ke Anggota dan Log Sistem. Pilih satu dan konsisten.

### 7.2 Halaman ADMIN

- `/admin/users`:
  - tabel Nama, Email, Peran, Status, dibuat, aksi.
  - filter peran/status/pencarian.
  - drawer create/update dengan field email, nama, peran, password opsional, status aktif.
  - tombol nonaktifkan/kaktifkan dengan `ConfirmModal`.
  - tanpa kolom sekolah, jurusan, NIM, NISN, kelas, jenis kelamin, dan profil siswa.
- `/admin/logs`:
  - filter rentang tanggal, aksi, entitas target, pencarian pelaku/email.
  - tabel waktu, pelaku (nama/email snapshot atau join), aksi, entitas, target, dan aksi detail.
  - drawer detail dengan metadata JSON diformat, ringkas, dan dapat disalin.
  - pagination dan empty state.
  - read-only; tombol hapus/edit tidak ada.
- Halaman `/admin/tracks`, `/admin/schools`, `/admin/majors` dan detail materi ADMIN dihapus. Perbaiki link/redirect yang menunjuk ke rute tersebut.

### 7.3 Halaman MENTOR

- `/mentor/tracks`: kartu daftar track milik MENTOR; filter hanya pencarian dan status publik/draft. Tambah track drawer tanpa sekolah/jurusan.
- `/mentor/tracks/[id]`: judul/deskripsi, status publik, tombol publikasi/draft, hapus, dan manajemen fase/sub-fase/materi.
- `TrackDetailManager.svelte`: hapus prop `majors`, selector jurusan, badge sekolah/jurusan, dan field `majorId`. Ganti dengan label "Track global" atau tanpa badge.
- Action `updateTrack` tidak mengirim `majorId`.
- `/mentor/tracks/[id]/materials/[materialId]`: tetap CRUD materi; tidak ada sekolah/jurusan.
- Public `TrackReader.svelte`: hapus badge sekolah/jurusan; gunakan label "Track global" atau tanpa badge.
- Publik `/tracks` dan `/tracks/[id]`: tetap memakai `TrackService` versi global; hanya track terbitan.

### 7.4 Desain

- Ikuti `DESIGN.md`: mode terang, border 1px, radius 6/8 px, tanpa shadow/gradient/emoji.
- Form create/edit memakai `FormDrawer` kanan; konfirmasi memakai `ConfirmModal`; tidak ada form multi-kolom di modal terpusat.
- Tabel memakai pola tabel yang ada, scroll horizontal di mobile, dan `EmptyState`/`PaginationFooter`.
- Status peran dan akun memakai pill/ badge dengan teks, bukan warna tunggal.
- Label bahasa Indonesia formal; tanggal dan angka memakai tabular numerals bila angka.

## 8. Service, validasi, dan audit

### 8.1 TrackService

- Hapus import `schools`, `majors`, `studentProfiles` dan logika skoping.
- `UserRole` hanya `['ADMIN', 'MENTOR']`.
- `Actor` hanya `id` dan `role`.
- `listTracksForManagement`: MENTOR hanya `created_by = actor.id`; ADMIN tidak dipakai untuk CRUD track. Jika admin tetap perlu daftar, buat read-only terpisah.
- `listPublishedTracks`: hanya filter `is_published`, pencarian, paginasi; tanpa sekolah/jurusan.
- `getPublishedTrack`: tanpa check SISWA; publikasi wajib `true`.
- `getTrackForManagement`: tanpa nama sekolah/jurusan; cek kepemilikan MENTOR.
- `createTrack`/`updateTrack`: tanpa `schoolId`/`majorId`; validasi hanya judul/deskripsi.
- `canManageTrack`: MENTOR hanya jika `created_by = actor.id`; ADMIN tidak dipakai.
- Tambah audit untuk `PHASE_CREATE/UPDATE/DELETE/REORDER`, `SUB_PHASE_*`, dan `MATERIAL_*` yang belum ada.
- Pertahankan audit `TRACK_CREATE/UPDATE/PUBLISH/UNPUBLISH/DELETE`.
- Pastikan delete track/phase/sub-fase/material memakai transaksi atau kaskade yang aman dan tidak menimpa audit.

### 8.2 AdminService

- Hapus `SchoolService` dan `MajorService`, atau pindahkan ke file/deprecated terpisah jika masih perlu transisi.
- `UserAdminService.list`: tanpa join `student_profiles`, `schools`, `majors`; filter peran/STATUS/pencarian; pagination.
- `create`: hanya field email, nama, peran ADMIN/MENTOR, password, status aktif; hash bcrypt; unique email.
- `update`: nama, peran, password opsional, status aktif; email immutable; validasi dan audit.
- Tambah `deactivate`/`reactivate`: cek user terakhir ADMIN dan self-deactivation; hapus sesi; audit.
- Tidak menyelesaikan data SISWA/profil siswa di service ini.

### 8.3 Validator

- `userCreateSchema`/`userUpdateSchema`: peran `ADMIN|MENTOR`; hapus `schoolId`, `nim`, `majorId`, `kelas`, `nisn`, `jenisKelamin`.
- `createTrackSchema`/`updateTrackSchema`: hapus `schoolId`/`majorId`; judul/deskripsi tetap.
- Hapus validator sekolah/jurusan bila tidak dipakai lagi.

### 8.4 Auth dan session

- `gatekeeper`: hapus cabang SISWA; default path ADMIN/MENTOR; `AuthUser` tanpa `schoolId`/`nim` setelah migrasi.
- `lucia`: `getUserAttributes` tanpa `schoolId`/`nim`; tipe peran hanya ADMIN/MENTOR.
- `actor`: `Actor` tanpa `schoolId`.
- Logout: tambah audit `LOGOUT` dengan actor dan metadata ringkas.
- Nonaktifkan user: hapus sesi Lucia; pastikan request berikutnya ditolak.

### 8.5 Audit

Peristiwa yang dicatat:

- `LOGIN`, `LOGIN_FAILED`, `LOGOUT`
- `USER_CREATE`, `USER_UPDATE`, `USER_DEACTIVATE`, `USER_REACTIVATE`
- `TRACK_CREATE`, `TRACK_UPDATE`, `TRACK_PUBLISH`, `TRACK_UNPUBLISH`, `TRACK_DELETE`
- `PHASE_CREATE/UPDATE/DELETE/REORDER`
- `SUB_PHASE_CREATE/UPDATE/DELETE/REORDER`
- `MATERIAL_CREATE/UPDATE/DELETE/REORDER`
- `LOG_VIEW` opsional; biasanya tidak perlu karena log tidak dapat dimodifikasi.

Metadata: ringkas, tanpa password/token/isi materi lengkap. Untuk materi, simpan ID dan judul; untuk user, simpan peran dan email bila relevan. Snapshot nama/email pelaku diisi saat log dibuat.

## 9. Tahapan

1. **Fase 0 — keputusan dan backup**
   - Konfirmasi: admin tidak CRUD track; SISWA dihapus permanen atau diarsipkan; pemilik track lama.
   - Backup DB, catat environment, siapkan jalur rollback.
2. **Fase 1 — perilaku dan data**
   - Tambahkan snapshot/index audit.
   - Perbarui service/validator/UI/auth/seed.
   - Set null kolom sekolah/jurusan; tangani akun SISWA; alokasikan kepemilikan track.
   - Uji alur admin/mentor/publik pada database staging.
3. **Fase 2 — pembersihan skema**
   - Migrasi enum dan drop kolom/tabel.
   - Perbarui tipe/relation/seed.
   - Verifikasi foreign key, count, dan build.
4. **Fase 3 — QA dan dokumentasi**
   - Uji regression, mobile, audit, dan seed.
   - Perbarui `CONTEXT.md` dan dokumentasi API bila perlu.
   - Hapus file/rute mati dan buka jalur rollback.

## 10. File yang diubah/dibuat/dihapus

Mengubah:

- `src/lib/server/db/schema.ts`
- `src/lib/server/services/track.service.ts`
- `src/lib/server/services/admin.service.ts`
- `src/lib/server/services/audit-log.service.ts`
- `src/lib/validators/auth.ts`
- `src/lib/validators/track.ts`
- `src/lib/server/auth/gatekeeper.ts`
- `src/lib/server/auth/lucia.ts`
- `src/lib/server/auth/actor.ts`
- `src/lib/components/AppShell.svelte`
- `src/lib/components/TrackDetailManager.svelte`
- `src/lib/components/TrackReader.svelte`
- `src/routes/(admin)/admin/users/+page.server.ts`
- `src/routes/(admin)/admin/users/+page.svelte`
- `src/routes/(admin)/admin/+page.server.ts`
- `src/routes/(mentor)/mentor/tracks/+page.server.ts`
- `src/routes/(mentor)/mentor/tracks/+page.svelte`
- `src/routes/(mentor)/mentor/tracks/[id]/+page.server.ts`
- `src/routes/(mentor)/mentor/tracks/[id]/+page.svelte`
- `src/routes/(public)/tracks/+page.server.ts`
- `src/routes/(public)/tracks/[id]/+page.server.ts`
- `src/routes/(auth)/logout/+server.ts`
- `src/lib/server/db/seed.ts`
- `.agents/lms_track_seeders.json` bila perlu disesuaikan

Baru:

- `src/routes/(admin)/admin/logs/+page.server.ts`
- `src/routes/(admin)/admin/logs/+page.svelte`
- Migrasi Drizzle dan/atau skrip migrasi data.
- Fungsi/query log di `audit-log.service.ts` atau service baru.

Dihapus/di-remove:

- `src/routes/(admin)/admin/tracks/**`
- `src/routes/(admin)/admin/schools/**`
- `src/routes/(admin)/admin/majors/**`
- `src/routes/(siswa)/**`
- Referensi menu/link ke rute tersebut.

## 11. Kriteria penerimaan

1. Tidak ada peran `SISWA` di enum, tipe, validasi, seed, atau UI setelah migrasi.
2. Track tidak menampilkan/menerima sekolah/jurusan; data track global dan publik hanya track terbitan.
3. MENTOR hanya dapat membuat/mengubah/menghapus track miliknya; aksi pada track orang lain ditolak.
4. ADMIN dapat CRUD anggota (create/read/update/nonaktifkan/kaktifkan) dan melihat log sistem read-only.
5. Log mencatat aksi track/fase/sub-fase/materi/login/logout/anggota dengan pelaku, aksi, entitas, target, waktu, dan metadata aman.
6. Seed tidak membuat sekolah/jurusan/siswa; membuat admin/mentor dan track global milik mentor.
7. Rute/admin/mentor/publik yang tidak relevan dihapus atau redirect; tidak ada link mati.
8. `npm run check`, lint, build, dan verifikasi migrasi lulus.
9. Uji data: tidak ada SISWA, tidak ada orphan FK, tidak ada track tanpa kepemilikan yang bisa diedit mentor yang salah.
10. Rollback/data arsip tersedia untuk akun SISWA dan pemetaan track–sekolah–jurusan.

## 12. Uji

- Unit: validator peran, kepemilikan track, guard last-admin/self-deactivate, enum migration.
- Integrasi: create/edit/deactivate user; login setelah nonaktifkan; log muncul; mentor lain tidak bisa edit track.
- UI: drawer create/edit, confirm deactivate, filter log, detail metadata, mobile.
- Migrasi: jalankan pada salinan database dengan data asli; hitung baris sebelum/sesudah; verifikasi tidak ada SISWA/orphan.
- Regression: publik membaca track terbitan; draft tidak publik; mentor CRUD hierarchy; admin tidak mengakses CRUD track.

## 13. Risiko dan pertanyaan

- **Penghapusan akun SISWA:** berdampak pada data PKL/profil. Default arsipkan lalu hapus; jika regulasi mensyaratkan retensi, butuh tabel arsip dan persetujuan.
- **Track milik ADMIN:** jika tidak dialokasikan, MENTOR tidak bisa mengeditnya. Wajib ada keputusan pemilik.
- **ADMIN tanpa CRUD track:** admin tidak dapat memperbaiki track milik mentor. Pertimbangkan aksi transfer kepemilikan atau override admin di fase berikutnya.
- **Penghapusan tabel:** memastikan tidak ada fitur lain/eksternal yang memakai `schools`, `majors`, `student_profiles`, atau PKL.
- **Log:** ukuran dan metadata; tetapkan retensi dan batasi filter/paginasi. Jangan simpan password/token/isi konten berlebih.
- **Enum PostgreSQL:** nilai tidak dapat dihapus langsung; gunakan enum baru dan cast.
- **Transisi kolom:** Fase 1 menetapkan null tetapi kolom masih ada; pastikan tidak ada UI/service yang membacanya kembali.
