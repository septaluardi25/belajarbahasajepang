# Issue Backlog: Migrasi Login Username, Reset Admin, Review Kode, Rapikan Style & Debugging

| Item | Nilai |
|---|---|
| Proyek | **Samido (`紙道`)** — Web Belajar Bahasa Jepang (Nol s.d. JLPT N5) |
| Tanggal | 24 November 2026 |
| Penyusun | Senior Engineer (Audit Code Review, Style, Debugging & Keselarasan PRD) |
| Target Pelaksana | Junior Programmer / Model AI Pelaksana |
| Dokumen Acuan Wajib | [PRD.md](./PRD.md) · [DESIGN.md](./DESIGN.md) · [DATABASE_DESIGN.md](./DATABASE_DESIGN.md) · [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) · [DEVELOPMENT_PLAN.md](./DEVELOPMENT_PLAN.md) |

---

## 0. Keputusan Produk & Aturan Emas (Wajib Dibaca Sebelum Coding)

Pelaksana **wajib** mengikuti keputusan berikut yang telah disetujui pemilik produk (jangan berimprovisasi di luar kesepakatan ini):

1. **Migrasi Penuh `email` → `username`:** Seluruh alur akun (**Daftar**, **Masuk**, tabel `users`, `rate_limits`, `UserProfile`, kode error `USERNAME_TAKEN`, dan seluruh dokumen teknis `PRD.md`, `DATABASE_DESIGN.md`, `API_DOCUMENTATION.md`, `DEVELOPMENT_PLAN.md`, `README.md`) diubah sepenuhnya dari `email` menjadi `username`.
2. **Aturan Format `username` & `password`:**
   - `username`: wajib cocok regex `^[a-z0-9_]{3,30}$`, dinormalisasi otomatis dengan `trim().toLowerCase()` (huruf kecil, angka, underscore; panjang 3–30 karakter; tanpa spasi).
   - `password`: minimal `8` karakter, maksimal `72` karakter (tidak perlu aturan simbol/kapital wajib).
3. **Kredensial Admin & Keamanan (`PRD.md` §5.0 & §8 — KETAT):**
   - **DILARANG** menulis password admin asli, secret JWT, atau URL database asli di dalam kode sumber, file migrasi SQL, file JSON, `.env.example`, unit test, maupun dokumentasi repository.
   - Kredensial akun admin **hanya** dibaca dari variabel environment lokal `apps/api/.env` (`ADMIN_USERNAME`, `ADMIN_PASSWORD`, `ADMIN_DISPLAY_NAME`).
   - Saat seeding (`npm run db:seed -w apps/api`), akun admin lama wajib dihapus terlebih dahulu lalu dibuat tepat **1 akun admin** baru dari `.env` (`role = 'admin'`).
4. **Batasan Teknologi & Desain:**
   - **Jangan** menambah library npm baru di luar daftar resmi [PRD.md §6](./PRD.md).
   - **Murni Website Responsif** (`1280px+` desktop web dan `360px+` mobile web browser — bukan aplikasi native).
   - **Patuhi [DESIGN.md](./DESIGN.md):** hanya gunakan palet *Kertas & Tinta* (`Washi`, `Kinari`, `Sumi`, `Nezumi`, `Hai`, `Shu`, `Matcha`, `Kincha`, `Beni-cha`), tanpa biru/ungu/neon, tanpa gradien, tanpa blur shadow.

---

## Ringkasan Daftar Issue & Urutan Pengerjaan

| ID | Judul | Prioritas | Dependensi |
|---|---|---|---|
| **ISS-01** | Migrasi Autentikasi `email` → `username` & Reset 1 Akun Admin | P0 (Tinggi) | — |
| **ISS-02** | Penyeragaman Style, Padding Halaman & Utilitas CSS (`DESIGN.md`) | P1 (Tinggi) | — |
| **ISS-03** | Perbaikan Bug, Keamanan & Debugging Hasil Code Review | P1 (Tinggi) | ISS-01 |
| **ISS-04** | Pembaruan & Penambahan Unit + Integration Test (`node:test`) | P0 (Tinggi) | ISS-01, ISS-03 |
| **ISS-05** | Sinkronisasi Dokumen & Verifikasi Gerbang Umum | P0 (Tinggi) | ISS-01 s.d. ISS-04 |

---

## ISS-01 — Migrasi Autentikasi `email` → `username` & Reset 1 Akun Admin

### Latar Belakang
Saat ini seluruh sistem autentikasi memakai kolom `users.email` dan variabel environment `ADMIN_EMAIL`. Produk mengubah mekanisme akun agar siswa dan admin cukup menggunakan `username` (lebih ringkas untuk pemula, tanpa perlu validasi alamat surel), serta mereset akun admin lama menjadi tepat 1 akun admin baru yang kredensialnya diatur lewat `.env` lokal.

### Cakupan Perubahan

#### 1. Database & Migrasi (`apps/api/migrations/`)
- Buat file migrasi baru **`apps/api/migrations/008_username_auth.sql`** (jangan ubah `002_auth.sql` yang sudah tercatat di `schema_migrations`):
  - Tambah kolom `username VARCHAR(30) NULL` pada tabel `users` (atau migrasi aman dari `email` eksisting dengan mengambil bagian sebelum `@` yang dibersihkan ke `[a-z0-9_]`, dijamin unik, minimal 3 karakter).
  - Hapus akun admin lama berbasis email sebelum/saat transisi agar tidak terjadi bentrok, lalu ubah kolom `username` menjadi `NOT NULL` dengan `UNIQUE KEY uq_users_username (username)`.
  - Hapus index `uq_users_email` dan kolom `email` dari tabel `users`.
  - Perbarui komentar/struktur `rate_limits.key` agar terdokumentasi sebagai format `login:<ip>:<username>` dan bersihkan entri `rate_limits` lama (`DELETE FROM rate_limits`).
  - *Catatan Teknis:* Pastikan setiap statement SQL dipisah `;` bersih (ingat `migrate.ts` mem-parsing statement per `;`).

#### 2. Shared Contracts (`packages/shared/`)
- `packages/shared/src/constants/index.ts`:
  - Ganti `ERROR_CODES.EMAIL_TAKEN` menjadi `ERROR_CODES.USERNAME_TAKEN: "USERNAME_TAKEN"`.
- `packages/shared/src/schemas/auth.schema.ts`:
  - Buat skema terpusat `usernameSchema`:
    ```ts
    z.string().trim().toLowerCase()
      .min(3, "Username minimal 3 karakter")
      .max(30, "Username maksimal 30 karakter")
      .regex(/^[a-z0-9_]+$/, "Username hanya boleh huruf kecil, angka, dan underscore (_)")
    ```
  - Perbarui `registerSchema`: `{ displayName, username, password }`.
  - Perbarui `loginSchema`: `{ username, password }` (normalisasi `trim().toLowerCase()`, wajib diisi).
  - Perbarui `userProfileSchema`: ganti `email` → `username`.

#### 3. Environment & Seeder 1 Akun Admin (`apps/api/`)
- `apps/api/src/config/env.ts` & `apps/api/.env.example`:
  - Ganti `ADMIN_EMAIL` → `ADMIN_USERNAME` dengan validasi `^[a-z0-9_]{3,30}$` (lowercase).
  - Di `apps/api/.env.example`, gunakan placeholder dummy aman (`ADMIN_USERNAME=admin_change_me`, `ADMIN_PASSWORD=change_me_admin_min_8_chars`).
  - **Instruksi Setup Lokal (di luar repo):** Minta pengembang/pemilik proyek memperbarui `apps/api/.env` lokal dengan `ADMIN_USERNAME` dan `ADMIN_PASSWORD` yang diinginkan sebelum menjalankan `db:seed`.
- `apps/api/scripts/seed.ts` (`seedAdminAccount`):
  - **Perbaikan bug laten:** Di dalam transaksi `withTransaction`, hapus dulu seluruh akun `role = 'admin'` yang `username`-nya berbeda dari `env.ADMIN_USERNAME` (atau hapus lalu buat ulang saat reset) **sebelum** `INSERT ... ON DUPLICATE KEY UPDATE` untuk `env.ADMIN_USERNAME`, sehingga database **selalu** memiliki tepat **1 akun admin** (tidak menyisakan akun admin email lama).
  - Pastikan log hanya mencetak `{ username, role: "admin" }` dan **tidak pernah** mencetak `ADMIN_PASSWORD` atau `passwordHash`.

#### 4. Backend Auth & Rate Limiter (`apps/api/src/`)
- `apps/api/src/modules/auth/auth.repo.ts`:
  - Ganti `UserRow.email` → `username`, `mapUserRowToProfile`, `findUserByEmail` → `findUserByUsername`, dan `createStudentUser` (`INSERT INTO users (username, password_hash, display_name, role)`).
- `apps/api/src/modules/auth/auth.service.ts`:
  - `registerUser`: cek `findUserByUsername`, lempar `409` dengan `ERROR_CODES.USERNAME_TAKEN` (*"Username sudah digunakan. Silakan pilih username lain."*).
  - `loginUser`: cari dengan `findUserByUsername`, tetap pertahankan `bcrypt.compare` terhadap `DUMMY_BCRYPT_HASH` (anti timing-attack), pesan error selalu *"Username atau password salah"* (`401 INVALID_CREDENTIALS`).
- `apps/api/src/middleware/rate-limit.ts`:
  - Ubah `buildLoginRateLimitKey(req)` agar membaca `req.body.username` (trim + lowercase) dan menghasilkan kunci `login:<ip>:<username>`.

#### 5. Frontend Auth & Profil (`apps/web/src/`)
- `apps/web/src/features/auth/pages/LoginPage.tsx`:
  - Ganti field `email` menjadi `username` (`type="text"`, `autoComplete="username"`, `autoCapitalize="none"`, `spellCheck={false}`, label *"Username"* + `<span lang="ja">ユーザー名</span>`, placeholder contoh `"mis. rina_n5"`).
- `apps/web/src/features/auth/pages/RegisterPage.tsx`:
  - Ganti field `email` menjadi `username` dengan petunjuk format (*"3–30 karakter: huruf kecil, angka, atau underscore (_)"*).
- `apps/web/src/features/dashboard/pages/DashboardPage.tsx`:
  - Pada kartu *Identitas Buku Latihan*, ganti baris `Email` (`user?.email`) menjadi `Username` (`@{user?.username}`).

### Kriteria Selesai (`ISS-01`)
- [x] `npm run db:migrate -w apps/api` dan `npm run db:seed -w apps/api` berjalan bersih tanpa error; `db:seed` dijalankan 2× berturut-turut tetap menghasilkan tepat **1 akun admin** (`SELECT COUNT(*) FROM users WHERE role = 'admin'` = `1`).
- [x] Registrasi, login, refresh, logout, dan `GET /api/v1/auth/me` bekerja penuh menggunakan `username` (tidak ada referensi field `email` tersisa di seluruh `apps/` & `packages/`).
- [x] Admin baru dari `.env` lokal dapat login melalui UI `/masuk` dan mendapatkan badge `Admin` di header/dasbor.
- [x] Tidak ada password asli yang tertulis di file repository mana pun.

---

## ISS-02 — Penyeragaman Style, Padding Halaman & Utilitas CSS (`DESIGN.md`)

### Latar Belakang (Hasil Audit Style)
Hasil audit visual & kode menemukan beberapa inkonsistensi styling yang membuat tampilan sejumlah halaman terasa menempel ke tepi atau tidak seragam:

1. **15 Halaman Tanpa Outer Container & Padding (Masalah Layout Utama):**
   - `apps/web/src/app/layouts/AppLayout.tsx` merender `<main className="flex-1"><Outlet /></main>` tanpa padding.
   - Halaman F4 & F11 (`HomePage`, `LoginPage`, `RegisterPage`, `DashboardPage`, `AttributionPage`) sudah memasang `mx-auto max-w-[1120px] px-4 py-8 sm:px-6`.
   - Namun **15 halaman F5–F10** berikut tidak memiliki padding horizontal/vertikal luar sehingga kontennya menempel langsung ke border sidebar kiri (desktop) dan tepi layar (mobile `360px`):
     - `KanaListPage.tsx`, `KanaDetailPage.tsx`
     - `KanaQuizSetupPage.tsx`, `KanaQuizSessionPage.tsx`, `KanaQuizResultPage.tsx`
     - `GrammarListPage.tsx`, `GrammarDetailPage.tsx`
     - `GrammarQuizSetupPage.tsx`, `GrammarQuizSessionPage.tsx`, `GrammarQuizResultPage.tsx`
     - `VocabListPage.tsx`, `VocabChapterPage.tsx`
     - `KanjiListPage.tsx`, `KanjiDetailPage.tsx`, `OnyomiKunyomiPage.tsx`
     - `SrsReviewPage.tsx`, `QuizHistoryPage.tsx`
2. **Duplikasi Nama Class Utilitas CSS:**
   - `paper-shadow` (5× di `LoginPage.tsx` & `RegisterPage.tsx`) vs `shadow-paper` (49× di halaman lain).
   - `text-beni-cha` / `bg-beni-cha` (6× di `button.tsx`, `LoginPage.tsx`, `RegisterPage.tsx`) vs `text-benicha` / `border-benicha` (35× di halaman lain).
   - `font-serif-jp` (51×) vs `font-serif` (seluruh Tailwind `@theme` sudah memetakan `--font-serif` ke `"Noto Serif JP"`).
3. **Bentuk Progress Bar `rounded-full`:**
   - Sesuai `DESIGN.md` §5 & §7, progress bar buku latihan seharusnya tajam/minimalis (`rounded-none` atau `rounded-[2px]`), bukan pill membulat `rounded-full` (terdeteksi di `KanaListPage.tsx`, `GrammarListPage.tsx`, `KanaQuizSessionPage.tsx`, `GrammarQuizSessionPage.tsx`, `GrammarQuizResultPage.tsx`, `SrsReviewPage.tsx`).

### Langkah Perbaikan
1. **Standardisasi Page Container:**
   - Buat komponen pembungkus tipis (mis. `PageContainer` di `apps/web/src/components/common/PageContainer.tsx`) atau terapkan padding konsisten pada `<main>` di `AppLayout.tsx` (perhatikan agar halaman yang sudah punya padding sendiri seperti `HomePage`, `LoginPage`, `RegisterPage`, `DashboardPage`, `AttributionPage`, `NotFoundPage` tidak mengalami *double padding*!).
   - Standar kontainer isi maksimal `max-w-[1120px] mx-auto w-full px-4 py-6 sm:px-6 sm:py-8` sesuai `DESIGN.md` §5.
2. **Satukan Token Utilitas CSS:**
   - Gunakan satu standar resmi di seluruh komponen: `shadow-paper`, `benicha` (atau `beni-cha` secara seragam di 100% file — pilih satu dan hapus duplikatnya), dan `font-serif` (hapus alias `font-serif-jp` yang duplikat jika tidak dibutuhkan lagi).
3. **Rapikan Sudut Progress Bar & Ikon Lingkaran Dekoratif:**
   - Ganti `rounded-full` pada track progress bar menjadi `rounded-[2px]` (tetap pertahankan `rounded-full` hanya untuk titik indikator status kecil `h-2 w-2`).
4. **Cek Responsif 360px & 1280px:**
   - Pastikan tidak ada *horizontal overflow* (`scrollWidth <= clientWidth`) pada lebar `360px` di semua halaman utama (`/`, `/masuk`, `/daftar`, `/dasbor`, `/kana/hiragana`, `/tata-bahasa/1`, `/kosakata/1`, `/kanji`, `/hafalan`, `/riwayat`).

### Kriteria Selesai (`ISS-02`)
- [x] Seluruh halaman memiliki margin/padding konsisten terhadap sidebar desktop dan tepi layar mobile `360px` tanpa *double padding* dan tanpa overflow horizontal.
- [x] Tidak ada lagi campuran `paper-shadow`/`shadow-paper` maupun `beni-cha`/`benicha` yang berbeda-beda antar halaman.
- [x] Seluruh halaman tetap 100% mematuhi aturan Anti-AI-Slop `DESIGN.md` (0 warna biru/ungu/neon, 0 gradien, 0 blur shadow).

---

## ISS-03 — Perbaikan Bug, Keamanan & Debugging (Hasil Code Review)

### Daftar Temuan Bug & Risiko dari Code Review

| # | Lokasi File | Temuan & Dampak | Arah Perbaikan |
|---|---|---|---|
| **B1** | `apps/web/src/features/auth/pages/LoginPage.tsx` & `RegisterPage.tsx` (baris 21) | **Potensi Open Redirect pada `?next=`:** `searchParams.get("next")` langsung dikirim ke `navigate(nextPath)` tanpa sanitasi. URL seperti `/masuk?next=//evil.com` atau `/masuk?next=https://evil.com` bisa mengarahkan keluar atau merusak rute. | Buat helper `getSafeNextPath(raw: string \| null, fallback = "/dasbor")`: hanya izinkan path yang diawali `/` tunggal (`raw.startsWith("/") && !raw.startsWith("//") && !raw.startsWith("/\\")`). |
| **B2** | `apps/web/src/features/auth/pages/RegisterPage.tsx` (baris 28–30, 61) | **Dead State `startingTrack`:** Pilihan *"Pemula Murni"* vs *"Lanjutan N5"* disimpan di state UI tetapi diabaikan saat submit (selalu redirect ke `/dasbor`). | Jika `?next=` tidak diset secara eksplisit, gunakan `startingTrack`: `"beginner"` → `/kana/hiragana`, `"n5"` → `/tata-bahasa` (atau tampilkan keterangan jujur jika tetap ke `/dasbor`). |
| **B3** | `apps/api/src/modules/auth/auth.repo.ts` & `apps/api/src/middleware/rate-limit.ts` | **Inkonsistensi Zona Waktu (`NOW()` vs `UTC_TIMESTAMP()`):** `signRefreshToken` membuat `expiresAt` dari JS UTC `Date`, sedangkan `revokeRefreshToken*` dan `rate_limits` memakai `NOW()` (zona waktu lokal MySQL, mis. WIB di localhost vs UTC di Railway). Bisa memicu kedaluwarsa lebih awal/lambat saat deploy ke cloud. | Gunakan `UTC_TIMESTAMP()` secara seragam di seluruh query timestamp (`refresh_tokens`, `rate_limits`, `lesson_progress`), dan pastikan pembacaan `DATETIME` dari `mysql2` konsisten terhadap UTC. |
| **B4** | `apps/web/src/features/srs/pages/SrsReviewPage.tsx` & `apps/web/src/features/srs/api/vocab-kanji-srs.api.ts` | **Stale SRS Queue dalam 60 Detik:** Karena `staleTime: 60_000` dan `useSubmitSrsReview` sengaja tidak me-refetch `srs.due` di tengah sesi, jika pengguna meninjau sebagian/seluruh kartu lalu pindah halaman dan kembali ke `/hafalan` dalam `< 60 detik`, kartu yang sudah direview bisa muncul kembali dari cache. | Panggil `queryClient.invalidateQueries({ queryKey: queryKeys.srs.due })` saat sesi selesai (`sessionCompleted`) atau di cleanup unmount `SrsReviewPage` bila `reviewedCount > 0`. |
| **B5** | `apps/web/src/app/layouts/AppLayout.tsx` (baris 229 & 263) | **Label Topbar & Sidebar Statis:** Header topbar selalu menampilkan teks statis `第 1 課 \| Buku Latihan Bahasa Jepang N5` meskipun pengguna berada di Bab 14, Kanji, atau Dasbor. | Tampilkan konteks judul dinamis berdasarkan `location.pathname` (mis. `/kana/*` → *"Aksara Kana"*, `/tata-bahasa/:bab` → `第 ${bab} 課`, `/kanji*` → *"Kanji Dasar N5"*, `/hafalan` → *"Hafalan SRS"*, `/dasbor` → *"Dasbor Progres"*). |
| **B6** | `apps/api/scripts/seed.ts` (baris 49–69) | **Risiko Duplikasi Akun Admin Saat Ganti Identifier:** `ON DUPLICATE KEY UPDATE` saja tidak menghapus akun admin lama bila identifier admin berubah, sehingga melanggar aturan **1 akun Admin** (`PRD.md` §5.0). | Ditangani bersamaan dengan `ISS-01`: hapus akun admin lama (`role = 'admin'`) yang berbeda sebelum upsert admin baru dalam satu transaksi. |

### Kriteria Selesai (`ISS-03`)
- [x] Seluruh 6 temuan (`B1`–`B6`) telah diperbaiki dan diverifikasi lewat debugging lokal serta test otomatis.
- [x] Tidak ada error di console browser maupun unhandled rejection di log server Express selama alur daftar, login, kuis, tata bahasa, kanji, SRS, dan dasbor.

---

## ISS-04 — Pembaruan & Penambahan Unit + Integration Test (`node:test`)

### Latar Belakang
Seluruh 8 integration test dan unit test backend saat ini masih mengirim payload `{ email, ... }` serta `ADMIN_EMAIL`. Selain memperbarui test eksisting, perlu ditambah test khusus untuk aturan validasi `username`, pencegahan duplikasi admin, dan sanitasi redirect.

### Daftar File Test yang Harus Diperbarui / Ditambah
1. **Unit Tests (Logika Murni):**
   - `apps/api/src/config/env.test.ts`: ganti `ADMIN_EMAIL` → `ADMIN_USERNAME`, tambah skenario penolakan `ADMIN_USERNAME` tidak valid (mengandung spasi/`@`/< 3 karakter).
   - `apps/api/src/lib/tokens.test.ts`: perbarui test `registerSchema` & `loginSchema` untuk validasi `username`:
     - Terima: `"admin"`, `"rina_01"`, `"Budi_N5"` (dinormalisasi ke `"budi_n5"`).
     - Tolak: `"ab"` (< 3 karakter), `"rina@mail.com"` (ada `@`/`.`), `"rina n5"` (ada spasi), panjang > 30 karakter.
   - `apps/api/src/lib/logger.test.ts` & `apps/api/src/middleware/middleware.test.ts`: ganti field sampel `email` jika masih dipakai, pastikan `admin_password` & `password` tetap tersensor `[REDACTED]`.
2. **Integration Tests (`apps/api/src/modules/**/*.test.ts`):**
   - `apps/api/src/modules/auth/auth.test.ts`:
     - Ganti seluruh payload register/login menjadi `username`.
     - Verifikasi duplikat `username` (termasuk beda huruf besar/kecil, mis. `Rina_01` vs `rina_01`) mengembalikan `409 USERNAME_TAKEN`.
     - Verifikasi rate limiter login menghitung gagal berdasarkan `login:<ip>:<username>` dan mengembalikan `429 RATE_LIMITED` pada percobaan ke-6.
     - Verifikasi `seedAdminAccount` / akun admin login menggunakan `env.ADMIN_USERNAME` & `env.ADMIN_PASSWORD` dengan `role: "admin"`, lolos `requireRole("admin")`, dan `SELECT COUNT(*) FROM users WHERE role = 'admin'` bernilai tepat `1`.
   - Perbarui helper registrasi user uji pada 6 file integration test lainnya agar memakai `username` (bukan `email`):
     - `apps/api/src/modules/kana/kana.test.ts`
     - `apps/api/src/modules/grammar/grammar.test.ts`
     - `apps/api/src/modules/quizzes/quizzes.test.ts`
     - `apps/api/src/modules/quizzes/grammar-quiz.test.ts`
     - `apps/api/src/modules/srs/vocab-kanji-srs.test.ts`
     - `apps/api/src/modules/progress/progress.test.ts`

### Kriteria Selesai (`ISS-04`)
- [x] `npm test -w apps/api` lulus **100% (0 gagal, 0 skipped)** dengan cakupan minimal seluruh 41 test eksisting + tambahan test validasi `username` & jaminan 1 akun admin.

---

## ISS-05 — Sinkronisasi Dokumen & Verifikasi Gerbang Umum

### Pembaruan Dokumen Wajib (Agar Sumber Kebenaran Tetap Sinkron)
Perbarui seluruh referensi `email` / `ADMIN_EMAIL` / `EMAIL_TAKEN` menjadi `username` / `ADMIN_USERNAME` / `USERNAME_TAKEN` pada:
1. [docs/PRD.md](./PRD.md) (§5.0, §11 Log Keputusan D22 baru tentang perubahan ke `username`, §13 Riwayat Revisi).
2. [docs/DATABASE_DESIGN.md](./DATABASE_DESIGN.md) (§4.2 tabel `users` & `rate_limits`, serta catatan migrasi `008_username_auth.sql`).
3. [docs/API_DOCUMENTATION.md](./API_DOCUMENTATION.md) (§1.2 kode error `USERNAME_TAKEN`, §3.1–3.5 payload & respons `username`).
4. [docs/DEVELOPMENT_PLAN.md](./DEVELOPMENT_PLAN.md) (§3.2 env vars `ADMIN_USERNAME`, F3 checklist).
5. [README.md](../README.md) (bagian konfigurasi `.env` lokal & panduan Vercel env vars).

### Checklist Gerbang Verifikasi Akhir (Wajib Lulus Semua)
Jalankan perintah berikut secara berurutan di PowerShell (gunakan `;`, bukan `&&` pada PowerShell 5.1):

```powershell
# 1. Migrasi & Seed 2x (uji idempotensi & pastikan tepat 1 akun admin)
npm run db:migrate -w apps/api; if ($?) { npm run db:seed -w apps/api }; if ($?) { npm run db:seed -w apps/api }

# 2. Typecheck, Lint, Build & Full Test Suite
npm run typecheck; if ($?) { npm run lint }; if ($?) { npm run build }; if ($?) { npm test -w apps/api }

# 3. Audit Keamanan Dependency
npm audit --omit=dev
```

- [x] `git status` & `git diff` diperiksa: **0** kredensial/password asli, **0** file `.env` yang ikut terlacak, **0** library di luar `PRD.md` §6.
- [x] Uji manual di browser (`http://localhost:5173`):
  - [x] Daftar akun siswa baru dengan `username` → berhasil masuk, reload halaman tetap login.
  - [x] Login akun admin dari `.env` lokal → berhasil masuk dengan peran `admin`.
  - [x] Cek visual desktop (`1280px`) & mobile web (`360px`) di `/`, `/masuk`, `/daftar`, `/dasbor`, `/kana/hiragana`, `/tata-bahasa/1`, `/kanji`, `/hafalan`, `/riwayat` — seluruh margin/padding rapi dan 0 console error.
