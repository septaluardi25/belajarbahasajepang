# Issue Backlog: Persiapan Deploy Vercel, Code Review & Perbaikan Bug

| Item | Nilai |
|---|---|
| Proyek | **Samido (`紙道`)** — Web Belajar Bahasa Jepang (Nol s.d. JLPT N5, 100% Static SPA) |
| Tanggal | 6 Desember 2026 |
| Penyusun | Senior Engineer (Pre-Deployment Audit, Code Review & Bug Triage) |
| Target Pelaksana | Junior Programmer / Model AI Pelaksana |
| Dokumen Acuan | [PRD.md](./PRD.md) · [DESIGN.md](./DESIGN.md) · [DATABASE_DESIGN.md](./DATABASE_DESIGN.md) · [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) · [DEVELOPMENT_PLAN.md](./DEVELOPMENT_PLAN.md) |

---

## 0. Ringkasan Hasil Code Review & Audit Kesiapan Deploy Vercel

Aplikasi sudah lulus build statis (`apps/web/dist/`), 23/23 unit test, dan 0 kerentanan `npm audit --omit=dev`. Namun hasil **code review menyeluruh** sebelum naik ke production Vercel menemukan **6 bug/kelemahan nyata di kode** dan **5 celah konfigurasi deployment Vercel** yang wajib dibereskan terlebih dahulu:

### Temuan Bug di Kode Aplikasi
1. **[HIGH] Bug Reload di Tengah Sesi Kuis (`KanaQuizSessionPage.tsx` & `GrammarQuizSessionPage.tsx`):**
   - Jika pengguna menjawab sebagian soal (mis. soal 1–5) lalu me-refresh halaman (`F5`), `currentIndex` selalu direset ke `0` alih-alih melanjutkan ke soal pertama yang belum dijawab (`answeredIndexes`), sehingga pengguna menjawab ulang soal yang sudah dikunci (`alreadyAnswered`).
2. **[HIGH] Bug Salah Jenis Sesi pada URL Kuis (`KanaQuiz*` & `GrammarQuiz*`):**
   - Tidak ada validasi `detailQuery.data.kind === "kana"` (atau `"grammar"`). Membuka `/tes/kana/5` padahal sesi `#5` adalah tes Tata Bahasa (atau sebaliknya) merender struktur soal yang salah.
3. **[HIGH] Anti-Pattern & Delay Animasi pada `KanjiStrokeViewer.tsx`:**
   - `setIsPlaying(false)` dipanggil di dalam *updater callback* `setVisibleCount((prev) => ...)` (melanggar aturan kemurnian React StrictMode).
   - Setelah menekan tombol **Ulang** (`visibleCount = 0`) lalu menekan **Putar**, goresan pertama tertahan jeda `750ms` sebelum mulai menggambar karena kondisi `handlePlay` hanya mengecek `visibleCount >= strokes.length` (tidak mengecek `visibleCount === 0`).
   - `pathRefs.current` tidak dipotong ulang saat berpindah dari kanji bergoresan banyak (mis. `語` = 14) ke kanji bergoresan sedikit (mis. `二` = 2).
4. **[MEDIUM] Belum Ada `ErrorBoundary` & Proteksi `localStorage` di Mode Privat / Kuota Penuh:**
   - `App.tsx` belum dibungkus React `ErrorBoundary`. Jika terjadi error runtime atau *chunk hash mismatch* sesaat setelah deploy baru di Vercel, pengguna akan melihat layar kosong (*white screen*).
   - Keempat store Zustand `persist` langsung memakai default `localStorage` tanpa wrapper aman terhadap `SecurityError` / `QuotaExceededError` (mis. Safari Private Browsing atau iframe ketat).
5. **[MEDIUM] Kebocoran Timer pada `AudioButton.tsx`:**
   - `window.setTimeout(() => setPlaying(false), 650)` tidak disimpan di `ref` dan tidak dibersihkan saat unmount atau klik berulang cepat.
6. **[LOW] Dead Code, Dependensi Tak Terpakai, Atribut `lang="ja"`, & Copy Usang:**
   - `apps/web/src/stores/quiz.store.ts` bersifat *write-only* (tidak pernah dibaca di mana pun).
   - Paket `motion` (`^12.6.3`) di `apps/web/package.json` tidak diimpor di satu pun file `apps/web/src/` (hanya memperlambat `npm ci` di Vercel).
   - Teks Jepang tanpa `lang="ja"` di `KanaQuizResultPage.tsx` (`成績表`) dan `GrammarQuizSetupPage.tsx` (`文法テスト`).
   - Copy lama `"100 Kanji"` masih tersisa di `apps/web/index.html` dan `NotFoundPage.tsx` (katalog saat ini **106 Kanji N5**); label topik di `GrammarQuizSetupPage.tsx` belum mencantumkan partikel `が・を` dan bentuk verba `て・ない・辞書形・た`.

### Temuan Kesiapan Deploy Vercel
1. **`vercel.json`:** Belum menetapkan `"framework": null` & `"installCommand": "npm ci"`, belum mengatur `Cache-Control` khusus untuk `/data/(.*)` (agar update materi JSON segera masuk tanpa cache basi) & `/index.html` (`no-cache`), belum mengecualikan `robots.txt` pada rewrite SPA, dan belum menyertakan header `Permissions-Policy`.
2. **Engine Node.js Vercel:** `package.json` memakai `"node": ">=24.0.0"`; di Vercel disarankan `"node": "24.x"` agar build environment selalu memakai Node 24 LTS secara eksplisit.
3. **Aset SEO & Metadata Produksi:** Belum ada `apps/web/public/robots.txt`, metadata OpenGraph (`og:title`, `og:description`, `og:type`) di `apps/web/index.html` belum lengkap, dan deskripsi masih menyebut `100 Kanji`.
4. **Gerbang CI Otomatis (`.github/workflows/ci.yml`):** Vercel hanya menjalankan `buildCommand` (tidak menjalankan `npm test`, `npm run lint`, dan `npm audit`). Perlu workflow CI ringan agar PR/push selalu tervalidasi sebelum tayang ke production.

### Aturan Wajib Pelaksana
- **Dilarang menambah library npm baru** di luar [PRD.md §6](./PRD.md).
- **Patuhi [DESIGN.md](./DESIGN.md) ("Kertas & Tinta"):** tidak ada biru/ungu/neon/gradien; semua teks Jepang wajib `lang="ja"`.
- **Murni Website Responsif** (`1280px+` desktop & `360px+` mobile web — bukan aplikasi native).
- **Jangan commit file `.env`, `.vercel/`, atau kredensial apa pun.**

---

## Ringkasan Urutan Pengerjaan Issue

| ID | Judul | Prioritas | Dependensi |
|---|---|---|---|
| **DEP-01** | Perbaikan Bug Kuis (`Reload Mid-Quiz` & Validasi `kind` URL) | P0 | — |
| **DEP-02** | Perbaikan Bug `KanjiStrokeViewer.tsx` & `AudioButton.tsx` | P0 | — |
| **DEP-03** | Tambah `AppErrorBoundary` & Wrapper `localStorage` Aman pada Zustand `persist` | P0 | — |
| **DEP-04** | Bersihkan Dead Code (`quiz.store.ts`, `motion`), `lang="ja"`, & Copy Usang | P1 | DEP-01 |
| **DEP-05** | Finalisasi Konfigurasi Vercel (`vercel.json`, `robots.txt`, `index.html`, CI & Uji Deploy) | P0 | DEP-01 s.d. DEP-04 |

---

## DEP-01 — Perbaikan Bug Kuis (`Reload Mid-Quiz` & Validasi `kind` URL)

### Tujuan
Menjamin sesi Tes Kana dan Tes Tata Bahasa tahan terhadap refresh browser (`F5`) di tengah pengerjaan dan tidak pernah merender data sesi lintas jenis tes.

### Daftar Pekerjaan
1. **Sinkronisasi Indeks Soal Saat Resume (`KanaQuizSessionPage.tsx` & `GrammarQuizSessionPage.tsx`):**
   - Saat `detailQuery.data` tersedia (ketika sesi belum selesai dan pengguna me-refresh halaman), hitung indeks soal pertama yang **belum ada** di `detailQuery.data.answeredIndexes` (mis. `questions.findIndex((q) => !answeredSet.has(q.index))`).
   - Jika `currentIndex` masih di soal yang sudah terjawab (pada pemuatan awal sesi yang di-resume), lompatkan `currentIndex` secara aman ke soal pertama yang belum terjawab (atau jika seluruh soal sudah terjawab tapi sesi belum difinalisasi, tampilkan tombol langsung *"Selesaikan & Lihat Hasil"*).
   - Pastikan tidak mereset `currentIndex` ketika pengguna sedang melihat panel `feedback` soal yang baru saja dijawab.
2. **Validasi Kecocokan `kind` pada 4 Halaman Kuis:**
   - `KanaQuizSessionPage.tsx` & `KanaQuizResultPage.tsx`: jika `detailQuery.data` ada dan `detailQuery.data.kind !== "kana"`, tampilkan pesan aman beserta tautan langsung ke rute yang benar (`/tes/tata-bahasa/:id` atau `/tes/tata-bahasa/:id/hasil`).
   - `GrammarQuizSessionPage.tsx` & `GrammarQuizResultPage.tsx`: lakukan pemeriksaan yang sama untuk `detailQuery.data.kind !== "grammar"` (tautan ke `/tes/kana/:id` atau `/tes/kana/:id/hasil`).

### Kriteria Selesai (`DEP-01`)
- [x] Menjawab soal 1–3 pada `/tes/kana/:id` atau `/tes/tata-bahasa/:id`, lalu menekan `F5`, langsung melanjutkan pada soal ke-4 (tidak mengulang dari soal ke-1).
- [x] Membuka URL sesi lintas jenis (`/tes/kana/<id_grammar>` atau sebaliknya) tidak menyebabkan tampilan rusak dan mengarahkan ke rute yang tepat.

---

## DEP-02 — Perbaikan Bug `KanjiStrokeViewer.tsx` & `AudioButton.tsx`

### Tujuan
Menghilangkan peringatan React StrictMode, bug delay pemutaran animasi setelah reset, stale refs pada perpindahan kanji, serta kebocoran timer tombol audio.

### Daftar Pekerjaan
1. **`apps/web/src/components/japanese/KanjiStrokeViewer.tsx`:**
   - **Pisahkan side-effect dari updater state:** pada `useEffect` interval playback, jangan panggil `setIsPlaying(false)` di dalam `setVisibleCount((prev) => ...)`. Biarkan `setVisibleCount((prev) => Math.min(prev + 1, strokes.length))`, lalu hentikan playback secara deklaratif lewat `useEffect` terpisah (atau saat `visibleCount >= strokes.length`).
   - **Perbaiki tombol Putar setelah Ulang:** di `handlePlay()`, ubah kondisi `if (visibleCount >= strokes.length)` menjadi `if (visibleCount === 0 || visibleCount >= strokes.length) setVisibleCount(1)` agar goresan ke-1 langsung tergambar tanpa jeda kosong `750ms`.
   - **Bersihkan stale refs:** saat `strokes` berubah, pangkas `pathRefs.current.length = strokes.length` di dalam `useLayoutEffect` sebelum mengukur `getTotalLength()`.
2. **`apps/web/src/components/japanese/AudioButton.tsx`:**
   - Simpan ID `setTimeout` di `React.useRef<number | null>(null)`.
   - Bersihkan timer sebelumnya sebelum membuat timer baru pada `handleClick`, dan bersihkan pada cleanup `useEffect` saat komponen di-unmount.

### Kriteria Selesai (`DEP-02`)
- [x] Klik **Ulang** → **Putar** pada `/kanji/何` langsung menggambar goresan 1 tanpa jeda kosong dan berhenti otomatis di goresan terakhir tanpa peringatan StrictMode di console.
- [x] Berpindah cepat antar-kanji (`/kanji/語` → `/kanji/一`) dan menekan tombol suara berulang cepat tidak menimbulkan warning/memory leak.

---

## DEP-03 — Tambah `AppErrorBoundary` & Wrapper `localStorage` Aman pada Zustand `persist`

### Tujuan
Menjaga aplikasi tidak pernah *white-screen* saat terjadi error runtime, kegagalan memuat chunk pasca-deploy Vercel, atau pembatasan `localStorage` di browser privat.

### Daftar Pekerjaan
1. **Buat `apps/web/src/components/common/AppErrorBoundary.tsx`:**
   - Class component React `ErrorBoundary` bergaya editorial **"Kertas & Tinta"** (`bg-washi`, `border-hai`, tombol `sumi`) dengan:
     - Judul ramah bahasa Indonesia (*"Terjadi Kendala Saat Memuat Halaman"*),
     - Deteksi khusus *dynamic import / chunk load error* (memberi pesan bahwa versi baru aplikasi tersedia),
     - Tombol **"Muat Ulang Halaman"** (`window.location.reload()`) dan tautan **"Kembali ke Beranda"** (`/`).
   - Bungkus `<AppRouter />` di dalam `apps/web/src/app/App.tsx` dengan `<AppErrorBoundary>`.
2. **Buat `apps/web/src/lib/safe-storage.ts`:**
   - Ekspor helper `safeLocalStorage` menggunakan `createJSONStorage` dari `zustand/middleware` yang membungkus `getItem`, `setItem`, dan `removeItem` dengan `try / catch` (jika `localStorage` diblokir oleh Private Mode atau penuh `QuotaExceededError`, fallback ke penyimpanan in-memory agar aplikasi tetap berjalan mulus tanpa crash).
   - Pasang `storage: safeLocalStorage` pada keempat store `persist` di `apps/web/src/stores/`:
     - `progress.store.ts`
     - `srs.store.ts`
     - `quiz-history.store.ts`
     - `preference.store.ts`

### Kriteria Selesai (`DEP-03`)
- [x] `App.tsx` terbungkus `<AppErrorBoundary>` yang teruji tidak merusak build/typecheck/lint.
- [x] Keempat store Zustand `persist` menggunakan `safeLocalStorage` dan tetap lulus seluruh unit test di lingkungan Node (`tsx --test`) maupun browser.

---

## DEP-04 — Bersihkan Dead Code, Dependensi Tak Terpakai, `lang="ja"`, & Copy Usang

### Tujuan
Merapikan codebase agar bebas dead code, mempercepat proses `npm ci` di Vercel, dan menjaga 100% kepatuhan aksesibilitas WCAG & konsistensi copy.

### Daftar Pekerjaan
1. **Hapus Dead Store `apps/web/src/stores/quiz.store.ts`:**
   - Hapus file `apps/web/src/stores/quiz.store.ts` dan hapus impor/pemanggilan `useQuizStore` / `setSessionId` yang tidak terpakai pada:
     - `KanaQuizSetupPage.tsx`
     - `KanaQuizResultPage.tsx`
     - `GrammarQuizSetupPage.tsx`
     - `GrammarQuizResultPage.tsx`
2. **Hapus Dependensi Tak Terpakai `motion`:**
   - Hapus `"motion"` dari `dependencies` di `apps/web/package.json` lalu jalankan `npm install` agar `package-lock.json` tetap sinkron dan lebih ramping untuk build Vercel.
3. **Lengkapi `lang="ja"` & Perbarui Copy Usang:**
   - `KanaQuizResultPage.tsx` (baris ~85): bungkus `成績表` dengan `<span lang="ja">成績表</span>`.
   - `GrammarQuizSetupPage.tsx` (baris ~128): bungkus `文法テスト` dengan `<span lang="ja">文法テスト</span>`; lengkapi deskripsi topik partikel (`助詞 (は・が・を・に・で・へ・も・の・と)`) dan verba (`動詞 (ます・て・ない・辞書形・た)`).
   - `NotFoundPage.tsx` (baris ~273): ubah `"±100 kanji N5"` menjadi `"106 kanji N5"`.
   - `DashboardPage.tsx` (komentar baris ~581): rapikan komentar lama `+ Info Akun` menjadi `+ Info Penyimpanan Lokal`.

### Kriteria Selesai (`DEP-04`)
- [x] `quiz.store.ts` dan paket `motion` sudah terhapus bersih; `package-lock.json` sinkron.
- [x] Pencarian `"100 Kanji"` / `"100 kanji"` di seluruh `apps/web/` (termasuk `index.html`) menghasilkan **0 hasil**.
- [x] Seluruh teks Jepang pada komponen halaman memiliki `lang="ja"`.

---

## DEP-05 — Finalisasi Konfigurasi Vercel (`vercel.json`, SEO, CI & Checklist Deploy)

### Tujuan
Memastikan konfigurasi deploy statis ke Vercel 100% optimal (routing SPA, caching per tipe aset, keamanan header, Node 24, dan gerbang CI otomatis).

### Daftar Pekerjaan
1. **Sempurnakan `vercel.json` di root:**
   - Tambahkan `"framework": null` dan `"installCommand": "npm ci"` agar Vercel mengeksekusi monorepo root dengan pasti tanpa salah deteksi framework.
   - Perbarui `rewrites` menjadi `"/((?!assets/|data/|kanjivg/|favicon\\.svg|robots\\.txt).*)"` → `"/index.html"`.
   - Lengkapi `headers`:
     - Pada `/(.*)`: tambahkan `Permissions-Policy: camera=(), microphone=(), geolocation=()` di samping `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`.
     - Tambahkan blok `Cache-Control: no-cache` untuk `/index.html`.
     - Tambahkan blok `Cache-Control: public, max-age=0, must-revalidate` untuk `/data/(.*)` agar setiap pembaruan materi JSON langsung terbaca tanpa cache basi.
     - Pertahankan `Cache-Control: public, max-age=31536000, immutable` untuk `/assets/(.*)` dan `/kanjivg/(.*)`.
2. **Sempurnakan `package.json`, `apps/web/index.html`, & `apps/web/public/robots.txt`:**
   - Root `package.json`: ubah `"engines": { "node": "24.x" }` (format resmi pilihan runtime Node 24 LTS di Vercel).
   - `apps/web/index.html`: perbarui `meta description` menjadi **106 Kanji N5 KanjiVG** dan tambahkan tag OpenGraph dasar (`og:title`, `og:description`, `og:type="website"`, `og:locale="id_ID"`).
   - Buat `apps/web/public/robots.txt`:
     ```txt
     User-agent: *
     Allow: /
     ```
3. **Tambahkan Workflow CI Ringan `.github/workflows/ci.yml`:**
   - Berjalan pada `push` (ke `main`) dan `pull_request` dengan `node-version: 24`:
     - `npm ci`
     - `npm run typecheck`
     - `npm run lint`
     - `npm test`
     - `npm run build`
     - `npm audit --omit=dev --audit-level=high`
4. **Verifikasi Lokal Simulasi Produksi & Panduan Deploy:**
   - Pastikan **tidak ada** file `.env` atau `.vercel/` yang ter-track di git (`git status`).
   - Pastikan seluruh rute deep-link (`/kana/hiragana`, `/tata-bahasa/14`, `/kanji/%E4%BD%95`, `/tes/tata-bahasa`, `/hafalan`, `/dasbor`, `/riwayat`, `/atribusi`) dan aset `/data/*.json`, `/kanjivg/*.svg`, `/robots.txt`, `/favicon.svg` terlayani dengan status `200 OK` pada `npm run preview -w apps/web`.

### Gerbang Verifikasi Akhir (Wajib Lulus Semua Sebelum Deploy Vercel)
Jalankan berurutan di PowerShell 5.1 (gunakan `;`, bukan `&&`):

```powershell
npm ci; if ($?) { npm run typecheck }; if ($?) { npm run lint }; if ($?) { npm run build }; if ($?) { npm test }; if ($?) { npm audit --omit=dev }
```

- [x] `npm ci`, `npm run typecheck`, `npm run lint`, `npm run build`, dan `npm test` lulus **100% (0 error, 0 warning)**.
- [x] `npm audit --omit=dev` melaporkan **0** kerentanan *high* atau *critical*.
- [x] `vercel.json` valid JSON, `apps/web/dist/robots.txt`, `apps/web/dist/favicon.svg`, `apps/web/dist/data/*.json` (6 file), dan `apps/web/dist/kanjivg/*.svg` (106 file) seluruhnya hadir di hasil build `apps/web/dist/`.
- [x] Siap deploy ke Vercel via Git push (atau CLI `vercel --prod` setelah login akun Vercel).
