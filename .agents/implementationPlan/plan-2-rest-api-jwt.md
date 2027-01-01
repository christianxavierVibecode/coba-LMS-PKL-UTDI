# Plan 2 — REST API Track, Sub-Fase, dan Materi dengan JWT

Status: Dijalankan 2027-01-01. API read JWT, auth service, dan log sistem sudah diimplementasi.
Tanggal: 2027-01-01
Dasar: keputusan meeting, `CONTEXT.md`, `DESIGN.md`, schema Drizzle, `TrackService`, auth, dan pola route SvelteKit.
Ketergantungan: Plan 1 menuntut track global dan peran ADMIN/MENTOR. Jika API dikerjakan sebelum Plan 1, jangan memakai filter sekolah/jurusan dan asumsikan track global.

## 1. Tujuan

1. Menyediakan endpoint REST baca untuk track, fase, sub-fase, dan materi agar aplikasi lain dapat mengonsumsi konten.
2. Menempatkan autentikasi dan pemberian token pada satu Authentication Service pusat.
3. Melindungi endpoint dengan middleware JWT yang memvalidasi signature, expiration, role, dan kepemilikan/izin akses data.
4. Menyediakan konten yang konsisten dengan versi web: track global, hierarki fase/sub-fase/materi, dan hanya track terbitan untuk publik/API umum.

## 2. Non-tujuan

- Endpoint write API (create/update/delete track, fase, sub-fase, materi). Pengelolaan tetap melalui web untuk MENTOR.
- Refresh token, SSO, atau keluarga algoritma JWT tambahan.
- Akses API tanpa kredensial. Endpoint publik web tetap bisa dibaca tanpa login, tetapi REST API membutuhkan JWT.
- Fitur sekolah/jurusan, peran SISWA, atau absensi.
- Real-time, notifikasi, atau optimasi search lanjutan.

## 3. Arsitektur

Komponen:

- Aplikasi konsumen: menyimpan access token dan mengirim `Authorization: Bearer <token>`.
- Route API SvelteKit di `src/routes/api/v1/...` dengan `+server.ts`.
- Auth middleware: membaca header, memverifikasi JWT, memuat user, memeriksa peran, dan menyiapkan `authContext`.
- `AuthService`: pusat verifikasi kredensial, penerbitan token, dan verifikasi token.
- JWT module: pembubuhan/pemverifikasi token dengan `jose`.
- `TrackService`/repository read: membaca track, fase, sub-fase, materi, dan menulis DTO.
- PostgreSQL: data track dan hierarki.
- Audit log: login gagal/berhasil API dan aksi auth yang penting.

### 3.1 Authentication Service pusat

Buat `src/lib/server/services/auth.service.ts`:

- `verifyCredentials(email, password)`: normalisasi email, ambil user, cek aktif, bcrypt compare, kembalikan data user atau error generik.
- `issueAccessToken(user)`: tanda tangani JWT dan kembalikan token + metadata exp.
- `verifyAccessToken(token)`: verifikasi signature, `exp`, `iss`, `aud`, dan algoritma; kembalikan claims atau error tiped.
- `getAuthContext(event)`: baca header, verifikasi token, muat user dari DB, dan kembalikan identitas/role saat ini.
- `authenticateRequest(event, allowedRoles)`: helper middleware yang menggabungkan langkah di atas dan menolak 401/403.

Web login harus memakai `AuthService.verifyCredentials` sebelum membuat sesi Lucia. Dengan ini verifikasi password/aktif tidak duplikat antara web dan API. Login web tetap membuat cookie sesi; login API mengembalikan access token.

`AuthService` tidak menerima password di log/audit. Error kredensial generik: "Email atau password salah."

### 3.2 JWT

- Algoritma: HS256.
- Secret: `JWT_ACCESS_SECRET`, minimal 32 byte acak. Tidak ada default. Jika belum diset, login/verifikasi gagal jelas.
- Expiriness: default 1 jam (`JWT_ACCESS_TTL=3600`), dikonfigurasi lewat env.
- Issuer: `JWT_ISSUER=nesaga-learning`.
- Audience: `JWT_AUDIENCE=nesaga-api`.
- Claims:
  - `sub`: id user;
  - `role`: ADMIN/MENTOR;
  - `email`, `nama`;
  - `iat`, `exp`;
  - `iss`, `aud`;
  - `jti` opsional untuk audit/revoked token di masa depan.
- Token access saja. Tidak ada refresh token di versi ini; klien login ulang setelah expiry. Logout web tidak membatalkan token API; untuk revokasi tambahkan `tokenVersion`/revocation list di fase berikutnya.
- Verifikasi memakai `jose.jwtVerify` dengan `algorithms: ['HS256']`, issuer, dan audience. Jangan memakai `jwt.decode` tanpa verifikasi.
- Secret disimpan di environment/server-only, bukan di client atau repositori. Rencanakan rotasi dan catat masa lalu token yang tetap valid sampai exp.

### 3.3 Middleware urutan

1. Bacalah `Authorization`; jika tidak ada atau format bukan `Bearer <token>`, respons 401 `MISSING_TOKEN`.
2. Verifikasi signature dan claims. Signature salah/token rusak → 401 `INVALID_TOKEN`. `exp` lewat → 401 `TOKEN_EXPIRED`. Claim `iss`/`aud`/alg salah → 401 `INVALID_TOKEN`.
3. Muat user oleh `sub`. User tidak ditemukan atau nonaktif → 401 `USER_UNAVAILABLE`.
4. Cek role terhadap daftar yang diizinkan endpoint. Role salah → 403 `FORBIDDEN_ROLE`.
5. Cek kepemilikan/izin data untuk resource. Detail di bagian 7.
6. Masukkan `authContext` ({ user, token }) ke handler dan jangan biarkan handler membaca header sendiri.

Gunakan role dari baris user saat ini, bukan hanya claim token, agar perubahan role atau status nonaktif langsung berlaku. Claim `role` tetap untuk klaim dan audit.

### 3.4 Error response

Format seragam:

```json
{ "error": { "code": "TOKEN_EXPIRED", "message": "Sesi token telah berakhir." } }
```

Kode:

| Kondisi                  | Status | Code               |
| ------------------------ | ------ | ------------------ |
| Tanpa bearer             | 401    | `MISSING_TOKEN`    |
| Signature/claims invalid | 401    | `INVALID_TOKEN`    |
| Expired                  | 401    | `TOKEN_EXPIRED`    |
| User hilang/nonaktif     | 401    | `USER_UNAVAILABLE` |
| Role tidak diizinkan     | 403    | `FORBIDDEN_ROLE`   |
| Draft/bukan pemilik      | 404    | `NOT_FOUND`        |
| Resource tidak ada       | 404    | `NOT_FOUND`        |
| Validasi query/body      | 400    | `VALIDATION_ERROR` |

Untuk draft yang tidak diakses, gunakan 404 agar keberadaan resource tidak bocor. Role yang jelas salah boleh 403. Jangan kembalikan stack trace atau detail internal.

## 4. Kontrak API

Base: `/api/v1`. Content-Type `application/json`; auth `Bearer`; CORS diatur terpisah.

| Method | Path                      | Auth                 | Deskripsi                                                   |
| ------ | ------------------------- | -------------------- | ----------------------------------------------------------- |
| POST   | `/auth/login`             | Tidak (rate-limited) | Verifikasi kredensial, kembalikan access token              |
| GET    | `/auth/me`                | Bearer               | User aktif berdasarkan token                                |
| GET    | `/tracks`                 | Bearer               | Daftar ringkasan track terbitan; opsional draft milik/admin |
| GET    | `/tracks/:trackId`        | Bearer               | Track lengkap dengan fase/sub-fase/materi                   |
| GET    | `/phases/:phaseId`        | Bearer               | Fase dengan sub-fase dan materi                             |
| GET    | `/sub-phases/:subPhaseId` | Bearer               | Sub-fase dengan materi dan ringkasan induk                  |
| GET    | `/materials/:materialId`  | Bearer               | Materi dengan rantai induk sub-fase/fase/track              |

Query `/tracks`:

- `page` default 1, minimal 1.
- `pageSize` default 20, maks 100.
- `q` pencarian judul (opsional).
- `includeDrafts` boolean default false. Jika true, hanya draft milik pemilik atau ADMIN yang disertakan; tetap bergabung dengan terbitan.

Response login:

```json
{
	"accessToken": "<jwt>",
	"tokenType": "Bearer",
	"expiresIn": 3600,
	"user": {
		"id": "<user-id>",
		"nama": "Nama",
		"email": "user@contoh.id",
		"role": "MENTOR"
	}
}
```

Response daftar track:

```json
{
	"data": [
		{
			"id": "<track-id>",
			"title": "Dasar Jaringan",
			"description": "Deskripsi",
			"isPublished": true,
			"createdAt": "2027-01-01T00:00:00.000Z",
			"updatedAt": "2027-01-01T00:00:00.000Z",
			"createdBy": { "id": "<user-id>", "nama": "Mentor" }
		}
	],
	"meta": { "page": 1, "pageSize": 20, "total": 1, "totalPages": 1 }
}
```

Response detail track:

```json
{
	"id": "<track-id>",
	"title": "Dasar Jaringan",
	"description": "Deskripsi",
	"isPublished": true,
	"createdAt": "2027-01-01T00:00:00.000Z",
	"updatedAt": "2027-01-01T00:00:00.000Z",
	"createdBy": { "id": "<user-id>", "nama": "Mentor" },
	"phases": [
		{
			"id": "<phase-id>",
			"title": "Fase 1",
			"description": "Deskripsi",
			"sortOrder": 1,
			"subPhases": [
				{
					"id": "<sub-phase-id>",
					"title": "1.1",
					"description": "Deskripsi",
					"sortOrder": 1,
					"materials": [
						{
							"id": "<material-id>",
							"title": "Materi",
							"content": "<p>HTML</p>",
							"attachments": [
								{
									"name": "latihan.pdf",
									"url": "https://app.contoh.id/uploads/latihan.pdf",
									"size": 12345
								}
							],
							"videoRecommendations": [],
							"sortOrder": 1
						}
					]
				}
			]
		}
	]
}
```

Response sub-fase dan materi menyertakan rantai induk ringkas (`track`, `phase`, `subPhase`) agar klien bisa navigasi. `content` HTML dikembalikan sebagai tersimpan; klien yang merender harus menerapkan sanitasi/CSP yang sesuai. Attachment dibuat absolut memakai origin request; URL video eksternal seperti tersimpan.

Aturan DTO:

- Tidak pernah memuat `password_hash`, token, atau field internal.
- Tidak memuat sekolah/jurusan karena track global.
- Timestamp ISO 8601 UTC.
- Urutan `sortOrder`, lalu `id` untuk determinisme.
- `Cache-Control` privat untuk konten terautentikasi; jangan cache publik tanpa kontrol.

## 5. Diagram sekuensial

### 5.1 Login dan penerbitan token

```mermaid
sequenceDiagram
  autonumber
  participant C as Aplikasi konsumen
  participant A as Route POST /api/v1/auth/login
  participant S as AuthService
  participant J as JWT module
  participant DB as PostgreSQL

  C->>A: email, password
  A->>A: cek rate limit per IP/akun
  A->>S: verifyCredentials(email, password)
  S->>DB: ambil user by email
  DB-->>S: user row
  alt user tidak ada / password salah / nonaktif
    S-->>A: error generik
    A->>A: audit API_LOGIN_FAILED tanpa password/token
    A-->>C: 401 generic
  else kredensial valid
    S->>J: issueAccessToken(user)
    J->>J: sign HS256 claims sub/role/email/nama/iat/exp/iss/aud
    J-->>S: accessToken, expiresAt
    S-->>A: token + user
    A-->>C: 200 accessToken, tokenType, expiresIn, user
  end
```

### 5.2 Pembacaan track dengan middleware JWT

```mermaid
sequenceDiagram
  autonumber
  participant C as Aplikasi konsumen
  participant R as Route GET /api/v1/tracks/:id
  participant M as Auth middleware
  participant J as JWT verify
  participant DB as PostgreSQL
  participant T as TrackService/read

  C->>R: GET /api/v1/tracks/:id + Bearer token
  R->>M: authenticateRequest(allowed roles ADMIN,MENTOR)
  M->>J: jwtVerify signature, exp, iss, aud
  alt token invalid / expired
    J-->>M: error
    M-->>C: 401 sesuai code
  else token valid
    M->>DB: ambil user by sub
    alt user tidak ada / nonaktif
      DB-->>M: none
      M-->>C: 401 USER_UNAVAILABLE
    else user aktif
      M->>M: cek role endpoint
      alt role tidak diizinkan
        M-->>C: 403 FORBIDDEN_ROLE
      else role diizinkan
        M->>T: getTrackForApi(trackId, authContext)
        T->>DB: query track, phases, subPhases, materials
        DB-->>T: rows
        alt track draft dan bukan pemilik/ADMIN
          T-->>R: 404
          R-->>C: 404 NOT_FOUND
        else track terbitan / pemilik / ADMIN
          T-->>R: DTO tree
          R-->>C: 200 JSON
        end
      end
    end
  end
```

### 5.3 Peran dan kepemilikan

```mermaid
sequenceDiagram
  autonumber
  participant C as Aplikasi konsumen
  participant M as Auth middleware
  participant S as Authorization/Service

  C->>M: request resource + token
  M->>M: verifikasi token dan user aktif
  M->>S: authorize(track/subPhase/material, authContext)
  alt role ADMIN
    S-->>M: izinkan
  else role MENTOR
    S->>S: cek published atau created_by = user.id
    alt published / pemilik
      S-->>M: izinkan
    else draft bukan milik
      S-->>M: 404 rahasia
    end
  end
  M-->>C: 200 atau 404/403
```

Untuk endpoint write di masa depan, aturan yang sama dipakai dengan syarat tambahan: MENTOR hanya `created_by` miliknya; ADMIN bisa override. Versi ini read-only.

## 6. Aturan kepemilikan dan visibilitas

- `canAccessTrack(user, track)` = `track.isPublished` OR `track.createdBy === user.id` OR `user.role === 'ADMIN'`.
- Daftar default hanya track terbitan. `includeDrafts=true` menfilter draft menjadi milik user/ADMIN.
- Fase/sub-fase/materi mewarisi izin induk track. Jalankan pemeriksaan pada track teratas, bukan hanya parent langsung.
- API read-only; tidak ada endpoint yang memakai token untuk menulis.
- MENTOR tidak dapat membaca draft track orang lain; ADMIN dan pemilik boleh.
- Role dan status aktif diambil dari DB setelah verifikasi token, sehingga token lama tidak memberi akses ke user yang sudah nonaktif/diperankan.
- Untuk endpoint write berikutnya, gunakan 403 `FORBIDDEN_OWNERSHIP` setelah memastikan resource ada; untuk read draft, 404 untuk mencegah enumeration.

## 7. Keamanan dan operasi

- Simpan `JWT_ACCESS_SECRET` di env/server-only; minimal 32 byte acak; tidak ada fallback di kode.
- Gunakan HTTPS di production; token tidak boleh ada di query string atau cookie API.
- CORS: izinkan origin eksplisit `API_CORS_ORIGIN`; izinkan header `Authorization`, `Content-Type`; metode `GET, OPTIONS`; jangan izinkan wildcard bersama kredensial. Karena memakai Bearer, `Access-Control-Allow-Credentials` tidak diperlukan.
- Rate limit login memakai `authRateLimiter` yang ada; kunci per IP dan/atau email; kembalikan 429.
- Audit `API_LOGIN`, `API_LOGIN_FAILED`, dan kegagalan auth dengan metadata route/IP/reason; jangan log token/password.
- Batasan paginasi dan ukuran response; hindari N+1; gunakan query hierarki terpusat atau batch, lalu assemble DTO.
- Index yang mendukung: `curriculum_tracks(is_published, updated_at)`, `phases(track_id, sort_order)`, `sub_phases(phase_id, sort_order)`, `materials(sub_phase_id, sort_order)`.
- Validasi query dengan Zod; `pageSize` dibatasi; `q` dibatasi panjang.
- Dokumentasikan versi API dan skema response; tambahkan OpenAPI bila ada kebutuhan konsumen.
- Konten HTML: storage sudah disanitasi di aplikasi; konsumen eksternal tetap harus mematuhi kebijakan CSP/sanitasi saat merender.
- Jangan menyembunyikan kegagalan server dengan detail; log internal, respons generik.

## 8. Tahapan

1. **Fase 0 — keputusan**
   - Konfirmasi JWT TTL, CORS origin, kebijakan draft, dan apakah API read-only.
   - Pastikan Plan 1 sudah menyiapkan track global/peran.
2. **Fase 1 — auth**
   - Tambahkan `jose`, env, `AuthService`, JWT module, login endpoint, `/auth/me`, audit, rate limit, unit test.
   - Siapkan web login memakai `verifyCredentials` bila sedang direfactor.
3. **Fase 2 — endpoint read**
   - Middleware, DTOs, repository/query, endpoint tracks/fases/sub-fases/materi, ownership/visibility, error mapping.
4. **Fase 3 — pengayaan**
   - CORS, rate limit read bila perlu, dokumentasi/OpenAPI, uji konsumen eksternal.
5. **Fase 4 — QA**
   - Test JWT/middlewares/endpoints, migrasi/seed, regression web.

## 9. File yang diubah/dibuat

Baru:

- `src/lib/server/services/auth.service.ts`
- `src/lib/server/auth/jwt.ts`
- `src/lib/server/api/auth.ts` (middleware/helper)
- `src/lib/server/api/http.ts` (response/error helper, opsional)
- `src/routes/api/v1/auth/login/+server.ts`
- `src/routes/api/v1/auth/me/+server.ts`
- `src/routes/api/v1/tracks/+server.ts`
- `src/routes/api/v1/tracks/[trackId]/+server.ts`
- `src/routes/api/v1/phases/[phaseId]/+server.ts`
- `src/routes/api/v1/sub-phases/[subPhaseId]/+server.ts`
- `src/routes/api/v1/materials/[materialId]/+server.ts`
- Test unit/integration.

Mengubah:

- `package.json` (tambahkan `jose`) dan `package-lock.json` bila install.
- `.env.example`/dokumentasi env: `JWT_ACCESS_SECRET`, `JWT_ACCESS_TTL`, `JWT_ISSUER`, `JWT_AUDIENCE`, `API_CORS_ORIGIN`.
- `src/lib/server/services/track.service.ts`: tambah fungsi read untuk API atau siapkan metode global yang konsisten dengan Plan 1.
- `src/lib/validators/auth.ts`: schema login/API bila perlu dipisah.
- `src/lib/server/services/audit-log.service.ts`: bila perlu metadata IP/route untuk API.
- `src/lib/server/auth/gatekeeper.ts`: bila web login dipakai ulang melalui `AuthService`.

## 10. Kriteria penerimaan

1. Login valid menghasilkan access token JWT dengan claims yang benar; login invalid/nonaktif menghasilkan 401 generik tanpa membocorkan penyebab.
2. Middleware menolak token tanpa/beberapa format salah, signature salah, expired, `iss`/`aud` salah, dan algorithm bukan HS256.
3. Endpoint read hanya untuk ADMIN/MENTOR; role lain 403.
4. Track terbitan dapat dibaca; draft hanya pemilik/ADMIN; draft lain 404.
5. Fase/sub-fase/materi mengembalikan data lengkap dan terurut, dengan rantai induk yang benar.
6. Tidak ada password hash, token, sekolah, atau jurusan di respons.
7. Paginasi/query valid, batas `pageSize` dipatuhi, dan response konsisten.
8. CORS dan rate limit berperilaku sesuai konfigurasi; audit login/gagalan tercatat.
9. Uji unit/integration dan regression web lulus; `npm run check`, lint, build lulus.
10. Dokumentasi env dan contoh request/response tersedia.

## 11. Uji

- Unit JWT: sign/verify, expired, tampilkan signature, algoritma salah, `iss`/`aud` salah, claims hilang.
- Middleware: tanpa header, bearer salah, user nonaktif, role salah, draft/pemilik/ADMIN.
- API: login, `/auth/me`, list paginasi/search, detail track, fase, sub-fase, materi, 404/400/401/403.
- Keamanan: respons tidak memuat password hash; CORS preflight; rate limit; audit tanpa token/password.
- Regression: web login/publik track tetap berfungsi; data global tanpa sekolah/jurusan.

## 12. Risiko dan pertanyaan

- **API vs publik:** "siapa saja" untuk halaman web tidak berarti API tanpa auth. Default: JWT wajib. Jika konsumen perlu anonim, pisahkan endpoint publik dan jangan campur dengan JWT.
- **Refresh/revocation:** tanpa refresh, klien login ulang tiap 1 jam. Jika UX menuntut lebih lama, tambahkan refresh token/rotation di fase terpisah.
- **HS256 vs RS256:** HS256 sederhana untuk satu API. Jika banyak pihak memverifikasi token, gunakan RS256/ES256 dengan public key/JWKS.
- **Draft visibility:** keputusan 404 untuk draft bukan milik penting untuk keamanan dan enumeration.
- **CORS:** origin ekspos harus dikelola; jangan izinkan semua origin di produksi.
- **Konten HTML:** jangan asumsikan konsumen aman; dokumentasikan sanitasi/CSP.
- **Ketergantungan Plan 1:** jika track masih punya sekolah/jurusan, API harus tetap mengabaikan filter tersebut dan tidak menghadirkan field global yang belum ada.
- **Batas ukuran:** materi/attachment besar dapat membuat response besar; tetapkan batas dan strategi paging/URL unduh bila perlu.

## 13. Implementasi dan verifikasi

Selesai:

- `AuthService`, JWT HS256, middleware, dan endpoint `/auth/login`, `/auth/me`, `/tracks`, `/tracks/:trackId`, `/phases/:phaseId`, `/sub-phases/:subPhaseId`, `/materials/:materialId`.
- Aturan draft: publik + milik MENTOR/ADMIN; draft milik MENTOR lain 404; `includeDrafts` sesuai peran.
- Audit `API_LOGIN`/`API_LOGIN_FAILED` dengan snapshot pelaku dan IP; tanpa password/token.
- Fitur log `/admin/logs` dengan filter aksi, entitas, teks, dan rentang tanggal; log read-only.
- Migration `drizzle/migrations/0001_audit_log_actor_snapshots.sql` untuk kolom snapshot pelaku. Database lokal sudah penerapan migration tersebut; untuk database baru, jalankan migrasi tersebut sebelum membuka `/admin/logs`.

Verifikasi pada database lokal:

- Login valid 200; tanpa token 401 `MISSING_TOKEN`; token rusak/expired/audience salah 401.
- Detail track 200; fase/sub-fase/materi 200 dengan rantai induk benar.
- Draft MENTOR lain 404; draft ADMIN/pemilik 200; `includeDrafts=true` sesuai peran.
- `/admin/logs` 200; filter `API_LOGIN_FAILED` dan rentang tanggal lama berperilaku benar.
- Halaman dokumentasi publik `/docs/api` dengan auth, endpoint, visibilitas, error, contoh curl, dan catatan; tautan ditambahkan di navigasi publik dan halaman login.
- `npm run check` 0 error dan `npm run build` lulus. Halaman dokumentasi dan `CodeBlock` lolos ESLint/Prettier; lint full repo masih menampilkan error lama di file yang tidak berubah.
