# Rencana Implementasi — Fitur Absensi Siswa PKL

Status: Draft untuk review, belum ada kode yang diubah.
Tanggal: 2027-01-01
Dasar: `CONTEXT.md`, `.agents/DESIGN.md`, schema Drizzle saat ini, pola route/service/app yang ada.
Lingkup: absensi harian siswa pada penempatan PKL, input mentor, self-check-in QR siswa, rekap, dan ekspor.

## 1. Kondisi project dan tujuan

Saat ini schema memakai model multi-sekolah dengan `schools`, `majors`, `users`, `student_profiles`, `curriculum_tracks`, `school_batches`, `pkl_placements`, dan `student_notes`. Tabel PKL (`school_batches`, `pkl_placements`, `student_notes`) belum dipakai UI dan belum ada seed. Belum ada tabel atau route absensi.

Tujuan fitur:

1. Mentor mencatat kehadiran siswa setiap hari PKL berdasarkan batch dan penempatan yang aktif.
2. Siswa melihat rekap absensi sendiri dan dapat melakukan check-in sendiri melalui QR saat sesi berlangsung.
3. Mentor dapat membuka, menutup, mengoreksi, dan mengekspor data absensi dengan kendali sekolah yang ketat.
4. Selalu ada jejak audit untuk aksi penting dan tidak ada data lintas sekolah.

Batasan versi 1:

- Absensi harian per batch, bukan absensi per materi/pertemuan track.
- Satu sesi absensi per batch per tanggal. Sesi pagi/siang terpisah tidak didukung di versi ini.
- Tidak ada pengajuan izin/sakit dari siswa. Status Sakit/Izin diisi mentor.
- Tidak ada fitur cek list/kelas terpisah; daftar siswa mengambil dari `pkl_placements` aktif.
- Tidak ada integrasi dengan jadwal dokumen atau sistem external.

## 2. Keputusan scope dan asumsi

| Hal                | Keputusan default                                                                       | Alasan                                                                                     |
| ------------------ | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Basis data absensi | `school_batches` + `pkl_placements`                                                     | Sudah ada di schema dan merepresentasikan siswa yang berada pada PKL suatu sekolah         |
| Rentang tanggal    | `session_date` harus berada pada `tgl_mulai`–`tgl_selesai` batch                        | Mencegah absensi di luar periode PKL                                                       |
| Status sesi        | `Draf`, `Berlangsung`, `Selesai`                                                        | Draf untuk penyusunan, Berlangsung untuk check-in dan input, Selesai untuk freeze check-in |
| Status catatan     | `Hadir`, `Terlambat`, `Sakit`, `Izin`, `Alpha`                                          | Kebutuhan operasional harian PKL                                                           |
| Check-in siswa     | QR dengan token tersignasi HMAC, waktunya dibatasi                                      | Mengurangi input manual dan abuse; token tidak memuat data pribadi                         |
| Koreksi mentor     | Boleh pada sesi Selesai, dicatat audit; koreksi setelah tutup butuh catatan             | Menjaga integritas rekap tanpa menghancurkan riwayat                                       |
| Hapus sesi         | Hanya `Draf`; `Berlangsung`/`Selesai` tidak boleh dihapus                               | Mencegah kehilangan data periode                                                           |
| Peran              | MENTOR kelola sekolahnya; ADMIN read-only lintas sekolah/sekolahnya; SISWA data sendiri | Konsisten dengan RBAC existing                                                             |
| Export             | Excel dan PDF                                                                           | Kebutuhan rekap guru/ortu/audit; dependency `xlsx` dan `jspdf` sudah ada                   |

Perlu konfirmasi jika nanti ada kebutuhan: beberapa sesi dalam satu hari, pengajuan izin otomatis dari siswa, atau absensi yang tidak terikat PKL placement.

## 3. User flow

### 3.1 Mentor

1. Mentor login dan masuk ke `/mentor/absensi`.
2. Halaman daftar menampilkan ringkasan: total sesi, sesi hari ini, jumlah Alfa, dan persentase kehadiran periode terpilih.
3. Mentor membuka filter: batch, tanggal/mulai–selesai, status, dan pencarian batch/jurusan.
4. Mentor membuat sesi melalui drawer kanan:
   - pilih batch aktif atau terjadwal;
   - tanggal harus dalam rentang batch;
   - jam mulai, jam selesai, dan toleransi keterlambatan (default 15 menit);
   - judul opsional, default "Absensi Harian".
   - Simpan menghasilkan sesi `Draf`.
5. Mentor membuka sesi `Draf` dan menekan "Buka". Sistem:
   - memvalidasi batch dan tanggal;
   - mengambil `pkl_placements` aktif pada tanggal tersebut, de-duplikat per siswa;
   - membuat satu `attendance_records` untuk setiap siswa dengan status `Alpha` dan sumber `AUTO`;
   - mengubah status sesi menjadi `Berlangsung`.
6. Mentor membuka rekap siswa. Tabel menampilkan nama, NISN, kelas, jurusan, status, jam check-in, dan catatan. Mentor dapat:
   - mencari siswa;
   - mengubah status dan catatan per baris;
   - menyimpan perubahan;
   - menandai banyak siswa Hadir/Alpha lewat aksi massal;
   - melihat hasil check-in QR siswa dan jam check-in.
7. Mentor menutup sesi:
   - sistem memastikan belum ada siswa aktif yang belum punya catatan, lalu membuat `Alpha` untuk siswa yang baru aktif;
   - mengubah status menjadi `Selesai` dan mengisi `closed_at`;
   - check-in QR ditolak setelah sesi Selesai;
   - mentor masih dapat mengoreksi status dengan catatan, dan perubahan tercatat audit.
8. Mentor membuka laporan/filter periode, melihat ringkasan per siswa dan detail per sesi, lalu mengekspor Excel atau PDF.
9. Mentor dapat menghapus sesi `Draf` melalui `ConfirmModal`. Sesi `Berlangsung`/`Selesai` tidak bisa dihapus.

### 3.2 Siswa

1. Siswa login dan masuk ke `/siswa/absensi`.
2. Halaman menampilkan ringkasan sendiri: jumlah sesi, Hadir, Terlambat, Sakit/Izin, Alpha, dan persentase kehadiran.
3. Siswa membuka filter batch/tanggal dan daftar sesi yang mencakup penempatannya.
4. Detail sesi menampilkan batch, tanggal, jam, status sesi, status catatan, jam check-in, dan catatan mentor.
5. Saat sesi `Berlangsung` dan dalam window check-in, siswa menekan "Scan QR" atau memindai kode dari layar mentor:
   - QR memuat `sessionId` dan token HMAC;
   - server memvalidasi token, status sesi, jam, sekolah, dan keberadaan penempatan aktif;
   - pertama kali: membuat/mengupdate catatan menjadi `Hadir` atau `Terlambat` dengan sumber `SELF`;
   - kombinasi berikutnya: idempotent, menampilkan status lama tanpa mengubah data;
   - jika catatan sudah `MANUAL` (Sakit/Izin/Alpha yang diubah mentor), siswa tidak dapat mengubahnya;
   - di luar window atau sesi Selesai: menampilkan penjelasan dan tidak menulis data.
6. Siswa tidak dapat melihat catatan siswa lain dan tidak dapat mengubah status miliknya sendiri kecuali lewat check-in QR.

### 3.3 Admin

1. ADMIN membuka `/admin/absensi` untuk tangkapan read-only lintas sekolah.
2. ADMIN memfilter batch, sekolah, tanggal, dan status; melihat ringkasan dan detail sesi tanpa akses edit.
3. ADMIN mengekspor laporan dengan izin yang sama seperti mentor sekolah yang relevan. ADMIN dengan `school_id` terikat hanya melihat sekolahnya.

## 4. Model data

Tambahan di `src/lib/server/db/schema.ts`:

```text
attendance_session_status: 'Draf' | 'Berlangsung' | 'Selesai'
attendance_status: 'Hadir' | 'Terlambat' | 'Sakit' | 'Izin' | 'Alpha'
attendance_source: 'AUTO' | 'MANUAL' | 'SELF'
```

### 4.1 `attendance_sessions`

- `id` UUID PK, default `gen_random_uuid()`.
- `school_id` UUID NOT NULL, FK `schools(id)` ON DELETE RESTRICT.
- `batch_id` UUID NOT NULL, FK `school_batches(id)` ON DELETE CASCADE.
- `session_date` DATE NOT NULL.
- `start_time` TIME NOT NULL.
- `end_time` TIME NOT NULL, cek `end_time > start_time`.
- `grace_minutes` INTEGER NOT NULL DEFAULT 15, cek `>= 0`.
- `status` enum NOT NULL DEFAULT 'Draf'.
- `title` TEXT NOT NULL DEFAULT 'Absensi Harian'.
- `created_by` UUID NULL, FK `users(id)` ON DELETE SET NULL.
- `closed_at` TIMESTAMPTZ NULL.
- `created_at`, `updated_at` TIMESTAMPTZ NOT NULL DEFAULT now().
- Unique `(batch_id, session_date)`.
- Index `(school_id, session_date)` dan `(status, session_date)`.

Catatan: batasan `session_date` dalam rentang batch tidak bisa dinyatakan sebagai `CHECK` karena merujuk tabel lain. Validasi dilakukan di service dan test integrasi.

### 4.2 `attendance_records`

- `id` UUID PK.
- `session_id` UUID NOT NULL, FK `attendance_sessions(id)` ON DELETE CASCADE.
- `student_id` UUID NOT NULL, FK `student_profiles(id)` ON DELETE CASCADE.
- `placement_id` UUID NOT NULL, FK `pkl_placements(id)` ON DELETE CASCADE.
- `status` enum NOT NULL DEFAULT 'Alpha'.
- `source` enum NOT NULL DEFAULT 'AUTO'.
- `check_in_at` TIMESTAMPTZ NULL.
- `checked_by` UUID NULL, FK `users(id)` ON DELETE SET NULL.
- `note` TEXT NULL, cek kosong/blank ditolak bila diisi.
- `created_at`, `updated_at` TIMESTAMPTZ NOT NULL DEFAULT now().
- Unique `(session_id, student_id)`.
- Index `(session_id)`, `(student_id, session_id)`, `(placement_id)`.
- Cek: bila `source` bukan `AUTO`, `checked_by` harus terisi.

Aturan konsistensi:

- `student_id` dan `placement_id` harus berada pada batch yang sama dengan sesi.
- `placement_id` harus aktif dan mencakup `session_date`, kecuali untuk koreksi historis yang disengaja; untuk v1, validasi ketat saat insert/generate dan koreksi data dilakukan lewat proses khusus.
- Satu siswa hanya punya satu catatan per sesi.

### 4.3 ERD ringkas

```text
schools 1---N school_batches 1---N attendance_sessions 1---N attendance_records N---1 student_profiles
pkl_placements 1---N attendance_records
users 1---N attendance_sessions (created_by)
users 1---N attendance_records (checked_by)
student_profiles 1---1 users
```

### 4.4 Migrasi dan seed

1. Generate migration Drizzle untuk dua tabel, enum, index, dan constraint.
2. Terapkan ke database lokal; verifikasi dengan `drizzle-kit check` dan query kanonical.
3. Perbarui seed:
   - tambahkan satu batch PKL aktif untuk sekolah contoh dengan rentang tanggal mencakup tanggal uji;
   - tambahkan `pkl_placements` untuk siswa seed yang relevan;
   - buat satu sesi `Selesai` dengan beberapa catatan dan satu sesi `Draf` agar daftar/rekap dapat dilihat.
4. Jika data `pkl_placements` lama duplikat per siswa/batch, bersihkan atau tambahkan constraint unik aktif sebelum fitur dipakai.

## 5. Aturan bisnis

| Situasi                   | Perilaku                                                                                                                                                 |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Buka sesi                 | Hanya `Draf`; batch harus `Terjadwal`/`Berjalan`; tanggal dalam rentang batch; buat catatan `Alpha`/`AUTO` untuk semua penempatan aktif pada tanggal itu |
| Check-in QR               | Hanya `Berlangsung`; token valid; sekarang antara `start_time - 30 menit` dan `end_time + grace_minutes`; di luar itu tolak                              |
| Waktu check-in            | Sebelum `start_time`: Hadir. Setelah `start_time + grace_minutes` sampai `end_time + grace_minutes`: Terlambat. Sebelum window: tolak                    |
| Catatan lama `AUTO`/Alpha | Check-in dapat mengupdate ke Hadir/Terlambat dan mengubah `source` menjadi `SELF`                                                                        |
| Catatan `MANUAL`          | Check-in tidak mengubah data; tampilkan status dan catatan mentor                                                                                        |
| Check-in ulang            | Idempoten: jika sudah `SELF` Hadir/Terlambat, kembalikan status yang sama tanpa insert/baru                                                              |
| Tutup sesi                | Hanya `Berlangsung`; isi `closed_at`; pastikan tidak ada siswa aktif tanpa catatan; kunci check-in                                                       |
| Koreksi mentor            | Boleh pada `Berlangsung`/`Selesai`; status Sakit/Izin wajib catatan; koreksi pada Selesai juga wajib catatan; semua perubahan audit                      |
| Hapus                     | Hanya `Draf`; cascade catatan; audit `DELETE_DRAFT`                                                                                                      |
| Laporan                   | Dasar: penempatan pada batch/rentang tanggal; left join sesi/catatan; siswa tanpa sesi ditampilkan dengan nol/belum ada data                             |
| Persentase kehadiran      | `Hadir / total sesi dengan catatan x 100`. `Terlambat` dilaporkan terpisah agar tidak menutupi keterlambatan                                             |
| Waktu                     | `session_date` tanggal lokal `Asia/Jakarta`; `check_in_at`/`closed_at` timestamptz; tampilkan dalam waktu lokal pengguna/Indonesia                       |

## 6. Service, validasi, dan API

Buat `src/lib/server/services/attendance.service.ts` mengikuti pola `TrackService`:

- `Actor` dengan `id`, `role`, `schoolId`.
- `listSessions`, `getSessionDetail`, `createSession`, `openSession`, `closeSession`, `updateRecord`, `checkIn`, `deleteDraft`, `getReport`, `exportReport`.
- Semua query memakai scoping server: MENTOR/ADMIN sekolah dibatasi `school_id`; SISWA dibatasi `student_profiles.user_id`.
- Hindari N+1: ambil sesi lalu records dengan `inArray`, agregasi dalam satu query atau pemetaan di memori.
- Transaksi untuk generate roster, tutup sesi, dan check-in agar tidak ada setengah data.
- Gunakan `attendanceRateLimiter` yang sudah ada untuk check-in, kunci per user dan IP.
- Validasi Zod di `src/lib/validators/attendance.ts`: create/open/close, update record, check-in token, filter laporan.
- Audit log actions: `ATTENDANCE_CREATE`, `ATTENDANCE_OPEN`, `ATTENDANCE_UPDATE`, `ATTENDANCE_CHECK_IN`, `ATTENDANCE_CLOSE`, `ATTENDANCE_DELETE_DRAFT`, `ATTENDANCE_EXPORT`. Metadata disimpan ringkas (status, session, student, old/new status); isi catatan kesehatan tidak dimasukkan penuh ke metadata.

Rute dan action:

| Rute                          | Fungsi                                                |
| ----------------------------- | ----------------------------------------------------- |
| `/mentor/absensi`             | Daftar sesi, create draft, buka sesi, hapus draft     |
| `/mentor/absensi/[sessionId]` | Detail, rekap, ubah catatan, tutup sesi, tampilkan QR |
| `/siswa/absensi`              | Ringkasan dan daftar sesi milik siswa                 |
| `/siswa/absensi/[sessionId]`  | Detail catatan milik siswa                            |
| `/siswa/absensi/scan`         | Halaman scanner kamera dan proses check-in            |
| `/admin/absensi`              | Daftar/read-only untuk ADMIN                          |
| `/api/attendance/export`      | Export Excel/PDF dengan filter dan autentikasi        |

QR: generate payload signed `{sessionId, exp}` menggunakan `ATTENDANCE_SECRET`; QR dirender client dengan `qrcode` dari data URL absolut. `/api/attendance/export` mengembalikan binary dan tidak boleh dipublikasikan.

## 7. Tampilan dan UX mengikuti DESIGN.md

- Mode terang, kanvas `#FFFFFF`, sidebar `#FAFAFA`, border `1px solid #E4E4E7`, aksi primary `#18181B`. Tidak ada gradient, glassmorphism, shadow berat, atau emoji.
- Inter untuk UI, JetBrains Mono untuk tanggal, jam, NIM/NISN, dan angka. Semua angka memakai `tabular-nums`.
- Tambahkan menu "Absensi" untuk MENTOR, SISWA, dan ADMIN read-only di `AppShell.svelte` dengan ikon SVG sederhana. Bottom nav mobile tetap maksimal tiga item dan label ringkas.
- Halaman daftar: `PageHeaderCard`, `StatCard` (pakai varian `attendance` yang sudah ada), `FilterBar`, tabel, `EmptyState`, `PaginationFooter`.
- Create/edit sesi: `FormDrawer` di kanan, form field standar, footer terlekat. Jangan taruh form multi-kolom di modal terpusat.
- Detail sesi mentor: kartu ringkasan sesi, kartu QR, tabel rekap dengan status select dan input catatan, aksi "Tutup Sesi" via `ConfirmModal`, aksi hapus hanya untuk Draf.
- Status pill: Hadir emerald, Terlambat amber, Sakit rose, Izin amber, Alpha slate; sesi Draf slate, Berlangsung amber, Selesai slate. Warna bukan satu-satunya indikator; teks dan dot selalu ada.
- Siswa: ringkasan, daftar, detail, tombol "Scan QR". Scanner memakai `html5-qrcode` di drawer, dengan fallback "hubungi mentor" bila kamera tidak tersedia.
- State: loading, empty (belum ada batch/placement/sesi), error, sesi belum buka, sesi tutup, sudah check-in, terlambat, ditolak di luar window.
- Mobile <640 px: form dan tabel menumpuk, tabel min-width 680 px dengan scroll horizontal, bottom nav tidak menutupi konten, drawer lebar penuh, target sentuh nyaman.
- Aksesibilitas: label, `aria-current`, fokus terlihat, keyboard, esc menutup drawer/scanner, dan pesan error jelas.

Catatan integrasi: `hooks.server.ts` saat ini memakai `Permissions-Policy: camera=()`. Agar scanner kamera berjalan, ubah menjadi `camera=(self)` (dan tetap batasi use-case scanner). Ini perubahan kecil tapi wajib.

## 8. Tahapan

1. **Fase 0 — Konfirmasi dan backup**
   - Konfirmasi asumsi batch/placement, satu sesi per hari, dan cakupan ADMIN.
   - Backup database dan catat env `ATTENDANCE_SECRET`.
2. **Fase 1 — Schema dan data**
   - Tambah enum/tabel/index/constraint, generate migrasi, terapkan, perbarui seed batch/placement/sesi contoh.
   - Verifikasi FK, unique, index, dan duplikat penempatan.
3. **Fase 2 — Service dan validasi**
   - Buat service, Zod, audit, rate limit, transaksi, dan fungsi tambah/buka/tutup/check-in/koreksi/ekspor.
   - Uji skenario batas dan isolasi sekolah.
4. **Fase 3 — UI mentor**
   - Daftar, drawer create, detail/rekap, QR, tutup, koreksi, laporan/ekspor.
5. **Fase 4 — UI siswa**
   - Daftar, detail, scanner, check-in, state keberhasilan/penolakan.
6. **Fase 5 — ADMIN read-only dan pendingin**
   - Halaman admin, export konsisten, penyegaran data, dokumentasi `CONTEXT.md` bila perlu.
7. **Fase 6 — Verifikasi**
   - `npm run check`, lint, build, test integrasi, uji manual mobile, dan uji export.

## 9. File yang direncanakan

Mengubah:

- `src/lib/server/db/schema.ts` — enum/tabel/relasi/index.
- Migrasi Drizzle baru.
- `src/lib/server/db/seed.ts` — batch/placement/sesi contoh.
- `src/hooks.server.ts` — izinkan kamera untuk scanner (`camera=(self)`).
- `src/lib/components/AppShell.svelte` — menu Absensi per peran.
- `src/lib/components/ui/StatCard.svelte` — bisa dipakai ulang, perubahan hanya jika perlu.
- `CONTEXT.md` — tambahkan istilah absensi bila disepakati.

Baru:

- `src/lib/server/services/attendance.service.ts`.
- `src/lib/validators/attendance.ts`.
- Halaman/action mentor, siswa, dan admin sebagaimana bagian 6.
- `src/routes/api/attendance/export/+server.ts`.
- Komponen: `AttendanceSessionDrawer.svelte`, `AttendanceRosterTable.svelte`, `QrScanner.svelte`, `AttendanceStatusBadge.svelte`.
- Test untuk aturan waktu, agregasi, RBAC, dan idempotensi.
- File rencana ini: `.agents/implementationPlan/siswa-absensi-pkl.md`.

## 10. Kriteria penerimaan

1. Tabel/enum/index/constraint tersedia, migrasi dari database kosong berhasil, dan seed memuat data batch/placement yang dapat dipakai.
2. MENTOR hanya mengubah absensi sekolahnya; ADMIN read-only sesuai cakupan; SISWA hanya melihat/mengubah catatan sendiri. Akses lintas sekolah gagal 403/404, bukan data kosong yang menyesatkan.
3. Membuat dan membuka sesi menghasilkan tepat satu catatan `AUTO`/Alpha per siswa aktif per tanggal; tidak ada duplikat.
4. Check-in QR mematuhi window dan aturan Hadir/Terlambat; check-in ulang idempotent; catatan manual tidak tertimpa; sesi Selesai menolak check-in.
5. Tutup sesi menutup check-in, memastikan roster lengkap, dan mengisi `closed_at`.
6. Setiap perubahan mentor dan check-in tercatat audit; hapus hanya Draf.
7. Rekap dan export cocok dengan data; persentase kehadiran memakai formula yang didefinisikan; Excel/PDF terbuka dan bisa dibaca.
8. Tampilan memakai prinsip DESIGN.md, responsif <640 px, tanpa emoji/gradient/shadow berlebihan, dan tetap usable dengan keyboard.
9. `npm run check`, lint, dan build lulus; test integrasi dan skenario kritis lulus.
10. Kinerja daftar/detail tetap wajar dengan index dan tanpa N+1; export data besar punya batas yang jelas.

## 11. Risiko dan hal yang perlu dikonfirmasi

- **Data PKL masih kosong:** fitur tidak punya siswa jika `pkl_placements` tidak diisi. Alternatif fallback absensi per kelas/tanggal membutuhkan scope tambahan.
- **Satu sesi per hari:** kalau butuh pagi/siang atau per pertemuan, unique constraint dan model perlu diubah.
- **QR bersama:** token sesi bisa dibagikan. Mitigasi: window waktu, rate limit, idempotent, audit. Jika butuh check-in per siswa, rencanakan kode unik per siswa di fase berikutnya.
- **Kamera:** perubahan Permissions-Policy berdampak ke halaman lain; pastikan tidak melebar tanpa perlu.
- **Koreksi sesi Selesai:** kebijakan catatan wajib perlu dipakai konsisten; jika tidak, riwayat bisa kabur.
- **Export PDF/Excel:** pastikan server punya waktu dan memori cukup; batasi jumlah baris dan fallback pesan jelas.
- **Zona waktu:** gunakan `Asia/Jakarta` secara eksplisit dan uji batas tanggal/jam.
- **ADMIN:** keputusan read-only vs edit. Default ini read-only.
- **Kebutuhan lanjutan:** ajukan izin/sakit dari siswa, absensi per pertemuan, dan integrasi jadwal di luar versi 1.
