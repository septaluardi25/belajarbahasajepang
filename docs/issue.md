# Issue Backlog: Migrasi ke Static SPA Tanpa Login (`localStorage` + Zustand `persist`) & Pengayaan Materi N5

| Item | Nilai |
|---|---|
| Proyek | **Samido (`紙道`)** — Web Belajar Bahasa Jepang (Nol s.d. JLPT N5) |
| Tanggal | 6 Desember 2026 |
| Penyusun | Senior Engineer (Audit Materi & Rencana Refactor Arsitektur) |
| Target Pelaksana | Junior Programmer / Model AI Pelaksana |
| Dokumen Acuan | [PRD.md](./PRD.md) · [DESIGN.md](./DESIGN.md) · [DEVELOPMENT_PLAN.md](./DEVELOPMENT_PLAN.md) |

---

## 0. Keputusan Arsitektur & Aturan Wajib (Baca Sebelum Mulai Coding)

Seluruh keputusan berikut telah disetujui pemilik produk. **Jangan berimprovisasi di luar batasan ini:**

1. **100% Static Frontend-Only SPA (Tanpa Login, Tanpa Backend, Tanpa MySQL/Railway):**
   - Seluruh sistem autentikasi (`/masuk`, `/daftar`, JWT, cookie, akun admin, `RequireAuth`) dan seluruh folder backend `apps/api/` **dihapus**.
   - Semua fitur (**Kana, Tes Kana, Tata Bahasa, Tes Tata Bahasa, Kosakata, Kanji, Hafalan SRS, Dasbor, Riwayat Skor**) dapat diakses langsung tanpa login.
   - Seluruh 6 dataset materi JSON dipindahkan ke **`apps/web/public/data/*.json`** dan dimuat *on-demand* via `fetch("/data/<file>.json")` (di-cache oleh TanStack Query `staleTime: Infinity`) agar bundle JS awal tetap ringan dan LCP mobile tetap `< 2,5 detik`.
2. **Penyimpanan Data Lokal Otomatis (`localStorage` via Zustand `persist`):**
   - Seluruh progres belajar, riwayat tes, jadwal SRS SM-2, dan preferensi baca disimpan otomatis di `localStorage` menggunakan `zustand/middleware` (`persist`) dengan `version: 1`.
   - **Tidak perlu** membuat fitur Ekspor/Impor Backup JSON maupun tombol Reset Progres pada tahap ini — cukup persist otomatis di `localStorage`.
3. **Pengayaan & Perbaikan Materi Ikut Dikerjakan:**
   - Seluruh temuan bug dan sugesti pengayaan pada 6 dataset materi (lihat `ISS-01`) wajib dikerjakan bersama migrasi ini dan divalidasi oleh unit test integritas materi (`ISS-06`).
4. **Batasan Ketat yang Tetap Berlaku:**
   - **Dilarang menambah library npm baru** di luar daftar yang sudah disetujui di `PRD.md` §6 (`zustand`, `wanakana`, `zod`, `@tanstack/react-query`, `@tanstack/react-table`, `lucide-react`, `sonner`, `motion`, `@fontsource/*`, Tailwind CSS, `shadcn/ui`, `tsx`/`node:test`).
   - **Murni Website Responsif** (`1280px+` desktop web dan `360px+` mobile web browser — bukan aplikasi native).
   - **Patuhi `DESIGN.md` ("Kertas & Tinta"):** hanya gunakan palet `Washi`, `Kinari`, `Sumi`, `Nezumi`, `Hai`, `Shu`, `Matcha`, `Kincha`, `Beni-cha` (0 biru/ungu/neon, 0 gradien, 0 blur shadow, semua teks Jepang wajib `lang="ja"`).

---

## Ringkasan Urutan Pengerjaan Issue

| ID | Judul | Prioritas | Dependensi |
|---|---|---|---|
| **ISS-01** | Perbaikan & Pengayaan 6 Dataset Materi di `apps/web/public/data/` + Aset KanjiVG | P0 | — |
| **ISS-02** | Pindahkan Mesin Logika Murni ke Client-Side (`apps/web/src/lib/`) | P0 | ISS-01 |
| **ISS-03** | Buat Zustand `persist` Stores (`progress`, `srs`, `quiz-history`, `preference`) | P0 | ISS-02 |
| **ISS-04** | Refactor 5 Adapter `*.api.ts` & Hapus Seluruh UI/Rute Login & Auth | P0 | ISS-02, ISS-03 |
| **ISS-05** | Hapus `apps/api/`, Bersihkan Workspace & Konfigurasi Vercel Static SPA | P0 | ISS-04 |
| **ISS-06** | Unit Test Logika Client-Side & Validasi Integritas Materi (`node:test`) | P0 | ISS-01 s.d. ISS-05 |
| **ISS-07** | Sinkronisasi Dokumen (`PRD`, `DEVELOPMENT_PLAN`, `README`, dll.) & QA Akhir | P1 | ISS-06 |

---

## ISS-01 — Perbaikan & Pengayaan 6 Dataset Materi (`apps/web/public/data/`) & KanjiVG

### Tujuan
Memindahkan seluruh materi dari `apps/api/seed/*.json` ke `apps/web/public/data/*.json` sekaligus memperbaiki bug materi dan menerapkan pengayaan pedagogis JLPT N5 hasil audit.

### Daftar Pekerjaan per Dataset

1. **`apps/web/public/data/kana.json` (211 huruf)**
   - Tambah `confusion_note` pada pasangan Katakana yang sering tertukar namun belum tercatat: **`ク / タ / ケ`**, **`ア / マ`**, **`コ / ユ / ヨ`**, **`ウ / ワ / フ / ラ`**, **`リ / ル`**, serta Hiragana **`あ / お`**.
   - Tambah catatan pelafalan partikel pada detail huruf Hiragana **`は`** (dibaca *wa* saat jadi partikel topik), **`へ`** (dibaca *e* saat jadi partikel arah), dan **`を`** (dibaca *o* saat jadi partikel objek).

2. **`apps/web/public/data/kana_words.json` (≥ 512 kata)**
   - **Perbaiki 2 bug level:**
     - Pindahkan **`katakana: ラジオ (rajio)`** dari Level 1 → **Level 2** (mengandung dakuten `ジ`), lalu isi slot Level 1 dengan kata Katakana murni Gojūon (tanpa dakuten/yōon/sokuon/`ー`, mis. `メロン` / `ホテル` jika belum ada).
     - Pindahkan **`hiragana: ばしょ (basho)`** dari Level 2 → **Level 3** (mengandung yōon `しょ`), lalu isi slot Level 2 dengan kata Hiragana Dakuten tanpa yōon/sokuon/`ー`.
   - Pastikan tetap **≥ 60 kata** untuk setiap pasangan `(script, level)` (Level 1–4, Hiragana & Katakana) dan **0 duplikat**.

3. **`apps/web/public/data/grammar_lessons.json` (25 bab, 51+ poin)**
   - **Tambah blok `conjugation-table` pada 3 bab kunci yang belum memilikinya:**
     - **Bab 8:** Tabel konjugasi 4 bentuk (*sekarang positif/negatif*) untuk `i-keiyōshi` (termasuk pengecualian **`いい → よくない`**) dan `na-keiyōshi`.
     - **Bab 12:** Tabel konjugasi 4 kuadran lengkap (*sekarang/lampau × positif/negatif*) untuk `i-keiyōshi` (termasuk **`いい → よかった / よくなかった`**) dan `na-keiyōshi`.
     - **Bab 20:** Tabel perbandingan bentuk sopan (*teineikei*) vs bentuk biasa (*futsūkei*) untuk Verba, `i-keiyōshi`, `na-keiyōshi`, dan Kata Benda.
   - **Pertegas catatan pengecualian & pola inti N5:**
     - Kotak/paragraf penekanan pengecualian **`行きます → 行って / 行った`** di Bab 14 & Bab 19.
     - Pertegas pola ajakan sopan **`～ませんか`** di Bab 6 serta kewajiban **`～なければなりません`** & ketidakharusan **`～なくてもいいです`** di Bab 17.
     - Tambahkan tabel ringkas referensi **jam/menit & perubahan bunyi** di Bab 4 serta **kata bantu bilangan (counter) inti** (`～つ`, `～人`, `～本`, `～枚`, `～台`) di Bab 11 (menggunakan blok `comparison` atau `text` terstruktur sesuai `grammarContentBlockSchema`).

4. **`apps/web/public/data/grammar_questions.json` (≥ 380 soal)**
   - Tambah variasi soal `conjugation` untuk bentuk pengecualian (**`いい`**, **`行きます`**, **`来ます`**, **`します`**) dan soal `particle` jebakan perbandingan (**`は vs が`**, **`に vs で`**, **`に vs へ`**).
   - Pastikan tetap **≥ 15 soal per bab** (Bab 1–25), mencakup ke-4 tipe soal (`particle`, `conjugation`, `reorder`, `mcq`), 0 duplikat prompt, dan semua kunci jawaban cocok dengan opsi.

5. **`apps/web/public/data/vocabulary.json` (650+ kata, Bab 1–25)**
   - **Ganti 5 duplikat murni lintas bab** (pada kemunculan di bab yang lebih tinggi) dengan kosakata N5 inti yang belum masuk (mis. nama musim/cuaca/warna/anggota keluarga):
     - `びょういん (病院)` (duplikat di Bab 18 — pertahankan di Bab 1).
     - `やくそく (約束)` (duplikat di Bab 25 — pertahankan di Bab 9).
     - `てつだいます (手伝います)` (duplikat di Bab 24 — pertahankan di Bab 14).
     - `よく` (duplikat di Bab 22 — pertahankan di Bab 9).
     - `いろいろ` (duplikat di Bab 20 — pertahankan di Bab 10).
   - **Perjelas konteks pada 8 kata polisemi autentik** (`かけます`, `おちゃ`, `とります`, `いくら`, `ききます`, `でます`, `おくります`, `こちら`) di `meaning_id` agar siswa langsung paham perbedaan konteksnya saat muncul di flashcard SRS.
   - Beri `id` unik deterministik (mis. `v-ch01-01` atau integer berurutan `1..650`) atau gunakan kunci stabil `${chapter}:${kana}:${kanji ?? ""}` agar referensi kartu SRS di `localStorage` tidak berubah.

6. **`apps/web/public/data/kanji.json` & `apps/web/public/kanjivg/` (100 → 106 kanji N5)**
   - Lengkapi contoh kata **`花`** agar memiliki contoh bacaan **Onyomi (`on`, mis. `花粉` / `生け花` / `花瓶`)** dan **Kunyomi (`kun`, mis. `花` / `花火`)**.
   - Untuk kanji yang pada level N5 dominan memakai 1 bacaan (seperti `駅`, `電`, `校`, `週`, `毎`, `午`), tambahkan catatan singkat pada penjelasan/contoh bahwa bacaan lainnya jarang digunakan pada tingkat N5.
   - **Tambahkan 6 Kanji N5 berfrekuensi sangat tinggi** beserta file `.svg` asli dari repositori resmi **KanjiVG** di `apps/web/public/kanjivg/`:
     - **`何`** (`04f55.svg`), **`語`** (`08a9e.svg`), **`車`** (`08eca.svg`), **`道`** (`09053.svg`), **`家`** (`05bb6.svg`), **`町`** (`0753a.svg`).
   - Pastikan setiap kanji memiliki `stroke_count` yang **sama persis** dengan jumlah elemen `<path>` di file SVG KanjiVG-nya, serta ≥ 3 contoh kata.

### Kriteria Selesai (`ISS-01`)
- [x] Keenam file JSON berada di `apps/web/public/data/` dan lolos validasi skema Zod dari `@samido/shared`.
- [x] Seluruh 106 file SVG KanjiVG tersedia di `apps/web/public/kanjivg/` dengan **0 mismatch** jumlah goresan.
- [x] 0 bug level di `kana_words.json` dan 0 duplikat murni di `vocabulary.json`.

---

## ISS-02 — Pindahkan Mesin Logika Murni ke Client-Side (`apps/web/src/lib/`)

### Tujuan
Memindahkan seluruh logika bisnis murni yang sebelumnya ada di backend (`apps/api/src/`) ke modul TypeScript murni di frontend agar aplikasi berjalan 100% tanpa server.

### Modul yang Harus Dibuat di `apps/web/src/lib/`
1. **`static-data.ts`**
   - Helper `loadKanaData()`, `loadKanaWordsData()`, `loadGrammarLessonsData()`, `loadGrammarQuestionsData()`, `loadVocabularyData()`, `loadKanjiData()` yang memanggil `fetch("/data/<file>.json")` dengan cache in-memory `Promise` agar setiap file JSON hanya diunduh maksimal 1× per kunjungan.
2. **`romaji-normalize.ts`**
   - Pindahkan langsung logika yang sudah teruji dari `apps/api/src/lib/romaji-normalize.ts` (memakai `wanakana` yang sudah terpasang di `apps/web`).
3. **`sm2.ts`**
   - Pindahkan langsung algoritma SM-2 dari `apps/api/src/lib/sm2.ts` (`calculateSm2Schedule`).
   - Tambahkan helper tanggal hari ini zona **WIB (`UTC+7`)** (`getTodayWibDateKey(now?: Date): string`) untuk menghitung kuota kartu baru harian `dailyNewCards` secara konsisten di browser pengguna.
4. **`quiz-engine.ts`**
   - Pindahkan logika pembuatan & penilaian sesi kuis dari `apps/api/src/modules/quizzes/quizzes.service.ts`:
     - `generateKanaQuizQuestions(words, config, retrySource?)`: mendukung mode `hiragana`, `katakana`, `mixed` (±50%/50%), Level 1–4, jumlah `10/20/30`, tipe `mcq`/`typing`/`mixed`, pengecoh (distractor) acak 3 opsi, dan `retryFromSessionId` (mengulang soal salah dari sesi sebelumnya).
     - `generateGrammarQuizQuestions(questions, config, retrySource?)`: filter per `chapters` atau per `topic` (`particle`/`verb`/`adjective`), jumlah `10/15/20`, pengacakan chip `reorder`.
     - `evaluateKanaAnswer(question, answer)` & `evaluateGrammarAnswer(question, answer)`: menilai seluruh tipe soal (`mcq`, `typing`, `particle`, `conjugation` dengan `wanakana`, `reorder` toleran spasi & tanda baca).
     - `computeGrammarResultSummary(session)`: menghitung `scorePercent`, `topicBreakdown`, dan `recommendedChapters` untuk bab dengan akurasi `< 60%`.
5. **`progress-summary.ts`**
   - Pindahkan logika `computeNextAction` (prioritas 1→5: Hiragana → Katakana → SRS Jatuh Tempo → Bab Tata Bahasa Berikutnya → Tes Tata Bahasa) dan `computeProgressSummary(...)` dari `apps/api/src/modules/progress/`.

### Kriteria Selesai (`ISS-02`)
- [x] Seluruh 5 modul murni bebas dari ketergantungan Node/MySQL/Express dan lolos `tsc --noEmit`.
- [x] Format DTO keluaran konsisten dengan tipe di `@samido/shared` sehingga komponen halaman hanya butuh perubahan minimal.

---

## ISS-03 — Buat Zustand `persist` Stores (`localStorage`)

### Tujuan
Menyimpan seluruh data pengguna (progres pelajaran, dek & jadwal SRS, riwayat kuis, serta preferensi baca) secara otomatis di `localStorage` dengan `zustand/middleware` (`persist`).

### Daftar Store di `apps/web/src/stores/`

1. **`progress.store.ts`** (`name: "samido_progress_v1"`, `version: 1`)
   - State:
     - `completedKanaRows: string[]` (format `hiragana:<rowKey>` / `katakana:<rowKey>`)
     - `completedGrammarChapters: number[]` (`1..25`)
   - Aksi:
     - `toggleKanaRow(script, rowKey, completed)`
     - `toggleGrammarChapter(chapter, completed)`

2. **`srs.store.ts`** (`name: "samido_srs_v1"`, `version: 1`)
   - State:
     - `cards: Record<string, LocalSrsCard>` — kunci stabil `vocab:<id>` atau `kanji:<character>`; field: `cardKey`, `itemType`, `itemRef`, `easeFactor` (default `2.5`), `intervalDays` (default `0`), `repetitions` (default `0`), `dueAt` (ISO string), `firstReviewedAt` (`string | null`), `lastReviewedAt` (`string | null`), `createdAt` (ISO string).
   - Aksi:
     - `addDeckCards(entries)` (idempoten — skip kartu yang sudah ada, kembalikan `addedCount` & `totalDeckCards`).
     - `reviewCard(cardKey, grade)` (menghitung jadwal baru lewat `calculateSm2Schedule`, mengisi `firstReviewedAt` jika masih `null`, memperbarui `dueAt` & `lastReviewedAt`).
     - Selector `getDueQueue(dailyNewLimit)`: memisahkan kartu ulangan jatuh tempo (`firstReviewedAt !== null && dueAt <= now`) + kartu baru (`firstReviewedAt === null`) dibatasi `max(0, dailyNewLimit - reviewedNewTodayWib)`.

3. **`quiz-history.store.ts`** (`name: "samido_quiz_history_v1"`, `version: 1`)
   - State:
     - `nextSessionId: number` (auto-increment mulai dari `1`)
     - `sessions: LocalQuizSession[]` (menyimpan maksimal **200 sesi terakhir** agar aman dari batas kuota `localStorage` 5MB).
   - Aksi:
     - `createSession(kind, config, questions)` → mengembalikan `sessionId`.
     - `recordAnswer(sessionId, questionIndex, userAnswer, isCorrect)`.
     - `finishSession(sessionId)` → menghitung `correct`, `durationSeconds`, `finishedAt`.

4. **`preference.store.ts`** (sudah ada: `name: "samido_ui_preferences"`)
   - Pertahankan `showFurigana`, `showRomaji`, `dailyNewCards` (pastikan `setDailyNewCards` meng-clamp nilai ke rentang bulat `5..30`).

### Kriteria Selesai (`ISS-03`)
- [x] Seluruh 4 store menggunakan `persist` (`zustand/middleware`) tanpa error TypeScript/ESLint.
- [x] Reload browser (`F5`) mempertahankan seluruh progres Kana, Bab Tata Bahasa, riwayat tes, jadwal SRS, dan preferensi baca di `localStorage`.

---

## ISS-04 — Refactor 5 Adapter `*.api.ts` & Hapus Seluruh Mekanisme Login/Auth

### Tujuan
Menghubungkan seluruh halaman UI ke data statis JSON + Zustand `persist` stores serta menghilangkan seluruh alur login/registrasi/proteksi rute.

### Cakupan Perubahan Frontend (`apps/web/src/`)

1. **Refactor 5 File Adapter Data (`features/*/api/*.api.ts`):**
   - `features/kana/api/kana.api.ts`: baca `/data/kana.json` via TanStack Query (`staleTime: Infinity`), gabungkan `completedRows` dari `useProgressStore`, dan `useToggleKanaRow` langsung memanggil `useProgressStore.getState().toggleKanaRow(...)`.
   - `features/grammar/api/grammar.api.ts`: baca `/data/grammar_lessons.json`, gabungkan `isCompleted` dari `useProgressStore`, `useToggleGrammarChapter` menulis ke `useProgressStore`, dan `useToggleReadingPreferences` cukup memperbarui `usePreferenceStore` (hapus panggilan `PATCH /users/me/settings`).
   - `features/kana-test/api/quizzes.api.ts`: `useCreateQuiz`, `useSubmitQuizAnswer`, `useFinishQuiz`, `useQuizDetail`, dan `useQuizHistory` (filter `kind`, sort `date_desc|date_asc|score_desc|score_asc`, pagination `10|20|50`) bekerja penuh terhadap `static-data.ts` + `quiz-engine.ts` + `useQuizHistoryStore`.
   - `features/srs/api/vocab-kanji-srs.api.ts`: baca `/data/vocabulary.json` & `/data/kanji.json`; `useAddSrsDeck`, `useSrsDue`, `useSubmitSrsReview`, dan `useUpdateDailyNewCards` bekerja langsung terhadap `useSrsStore` + `usePreferenceStore`.
   - `features/dashboard/api/dashboard.api.ts`: hitung `ProgressSummaryData` secara reaktif dari `useProgressStore`, `useSrsStore`, `useQuizHistoryStore`, dan `usePreferenceStore` lewat `computeProgressSummary`.

2. **Hapus File & Rute Auth:**
   - **Hapus:**
     - `apps/web/src/features/auth/` (`LoginPage.tsx`, `RegisterPage.tsx`, `AuthWorkbookHero.tsx`)
     - `apps/web/src/stores/auth.store.ts`
     - `apps/web/src/components/common/RequireAuth.tsx`
     - `apps/web/src/lib/api-client.ts`
     - `apps/web/src/lib/navigation.ts`
   - **`apps/web/src/app/router.tsx`:** Hapus rute `/masuk` dan `/daftar`, hapus pembungkus `<RequireAuth>` pada seluruh rute (`/tes/*`, `/hafalan`, `/dasbor`, `/riwayat`).
   - **`apps/web/src/app/providers.tsx`:** Hapus `AuthBootstrap` dan seluruh logika refresh token.

3. **Rapikan UI Halaman yang Sebelumnya Bergantung pada Login:**
   - **`AppLayout.tsx`:** Hapus tombol *Masuk*, *Daftar*, *Keluar*, badge *Admin*, serta polling `GET /api/v1/health`. Ganti pil status topbar menjadi indikator tenang *"Tersimpan Lokal"* (sesuai gaya `DESIGN.md`, tanpa request jaringan).
   - **`HomePage.tsx`:** Tombol CTA utama langsung mengarah ke `/kana/hiragana` (atau `/dasbor` jika sudah punya progres).
   - **`KanaListPage.tsx`, `GrammarDetailPage.tsx`, `VocabChapterPage.tsx`, `KanjiListPage.tsx`:** Hapus seluruh cek `if (!user) navigate("/masuk")` dan teks *"Masuk untuk tandai selesai"* — tombol tandai selesai & tambah dek SRS langsung aktif untuk semua pengunjung.
   - **`DashboardPage.tsx`:** Hapus sapaan berbasis `user.displayName`, badge `Admin`, dan kartu *"Identitas Buku Latihan"* (`username`/`role`); ganti judul menjadi *"Dasbor Progres Belajar"* dengan catatan bahwa progres tersimpan otomatis di browser ini (`localStorage`).
   - **`SrsReviewPage.tsx`:** Baca `dailyNewCards` dari `usePreferenceStore` (bukan `useAuthStore`).

### Kriteria Selesai (`ISS-04`)
- [x] Tidak ada satu pun referensi `useAuthStore`, `RequireAuth`, `apiClient`, `/masuk`, `/daftar`, atau `/api/v1` tersisa di seluruh `apps/web/src/`.
- [x] Seluruh 10 menu navigasi dapat dibuka dan digunakan langsung tanpa halaman login.
- [x] Mengubah `dailyNewCards` (`5..30`), menandai baris Kana/Bab Tata Bahasa, mengerjakan kuis Kana/Tata Bahasa, menambah dek SRS, dan menilai kartu flash langsung memperbarui `/dasbor` dan `/riwayat` secara real-time.

---

## ISS-05 — Hapus `apps/api/`, Bersihkan Workspace & Konfigurasi Vercel Static SPA

### Tujuan
Menyederhanakan proyek menjadi monorepo ringan (atau static web + shared schemas) yang siap deploy ke Vercel tanpa server Express maupun database Railway MySQL.

### Daftar Pekerjaan
1. **Hapus Backend:**
   - Hapus seluruh folder **`apps/api/`** (termasuk `migrations/`, `seed/`, `scripts/`, `src/`, `.env`, `.env.example`) dan folder `api/` jika ada.
   - Perbarui `package-lock.json` dengan menjalankan `npm install` agar seluruh dependensi server (`express`, `mysql2`, `bcrypt`, `jsonwebtoken`, `helmet`, `cors`, `cookie-parser`, `express-rate-limit`, `dotenv`) terhapus bersih.
2. **Bersihkan `packages/shared/`:**
   - Hapus `packages/shared/src/schemas/auth.schema.ts` dan ekspornya di `packages/shared/src/index.ts`.
   - Hapus konstanta/tipe yang hanya milik server auth (`USER_ROLES`, `ERROR_CODES` auth, `ApiResponse` jika tidak dipakai lagi).
   - Pertahankan skema Zod untuk seluruh materi (`kana`, `grammar`, `quiz`, `vocab-kanji-srs`, `progress`) agar tetap menjadi sumber kebenaran validasi data statis JSON & unit test.
3. **Bersihkan Konfigurasi Vite & Tambahkan `vercel.json` Static:**
   - `apps/web/vite.config.ts`: hapus konfigurasi `proxy: { "/api": ... }`, pertahankan header keamanan CSP ketat (`default-src 'self'`, `script-src 'self'`, `style-src 'self' 'unsafe-inline'`, `img-src 'self' data:`, `font-src 'self'`, `connect-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`).
   - Hapus `apps/web/.env` & `apps/web/.env.example` jika tidak ada variabel env yang tersisa.
   - Buat **`vercel.json`** di root untuk static SPA:
     - `buildCommand`: `"npm run build -w apps/web"`
     - `outputDirectory`: `"apps/web/dist"`
     - `rewrites`: SPA fallback ke `/index.html` untuk semua rute non-aset (`/((?!assets/|data/|kanjivg/|favicon\\.svg).*)`).
     - `headers`: pasang header CSP, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, serta `Cache-Control: public, max-age=31536000, immutable` untuk `/assets/(.*)` dan `/kanjivg/(.*)`.
4. **Siapkan Script Test Frontend:**
   - Tambahkan `"test": "tsx --test \"src/**/*.test.ts\""` di `apps/web/package.json` (pastikan `tsx` ada di `devDependencies` root atau `apps/web`).

### Kriteria Selesai (`ISS-05`)
- [x] Folder `apps/api/` tidak ada lagi; `npm install`, `npm run typecheck`, `npm run lint`, dan `npm run build` berjalan bersih tanpa referensi backend/MySQL.
- [x] `npm run preview -w apps/web` menyajikan seluruh aplikasi beserta `/data/*.json` dan `/kanjivg/*.svg` tanpa perlu server backend berjalan di port 3000.

---

## ISS-06 — Unit Test Logika Client-Side & Validasi Integritas Materi (`node:test`)

### Tujuan
Memastikan seluruh logika inti yang dipindahkan ke frontend dan seluruh 6 file materi JSON teruji otomatis tanpa regresi.

### Daftar File Test (`apps/web/src/**/*.test.ts`)
1. **`apps/web/src/lib/romaji-normalize.test.ts`**
   - Seluruh skenario Hepburn/Kunrei (`shi/si`, `tsu/tu`, `chi/ti`, `fu/hu`, `ji/zi`), `n/nn/m` sebelum `b/p/m` (`shinbun/sinbun/shimbun/shinnbun`), sokuon (`きっぷ`), vokal panjang (`koohii/kōhī/kouhii`), dan penolakan ejaan salah (`kohii`).
2. **`apps/web/src/lib/sm2.test.ts`**
   - Seluruh skenario nilai `again` (`q=0`), `hard` (`q=3`), `good` (`q=4`), `easy` (`q=5`), floor `easeFactor >= 1.30`, dan perhitungan batas kartu baru harian berdasarkan tanggal WIB (`UTC+7`).
3. **`apps/web/src/lib/quiz-engine.test.ts`**
   - Generator tes Kana: mode `mixed` membagi ±50% Hiragana & ±50% Katakana, 4 opsi MCQ unik, `retryFromSessionId` hanya mengambil soal salah.
   - Generator & penilai tes Tata Bahasa: lulus untuk keempat tipe (`particle`, `conjugation`, `reorder`, `mcq`), `topicBreakdown` akurat, dan `recommendedChapters` terisi untuk bab `< 60%`.
4. **`apps/web/src/lib/progress-summary.test.ts`**
   - Menguji seluruh 5 tingkat prioritas `nextAction` (Hiragana → Katakana → SRS jatuh tempo → Bab Tata Bahasa berikutnya → Tes Tata Bahasa) serta kondisi awal 0%.
5. **`apps/web/src/lib/content-integrity.test.ts`**
   - Memvalidasi keenam file di `apps/web/public/data/*.json` terhadap skema Zod `@samido/shared`.
   - Memastikan:
     - `kana.json`: 211 huruf lengkap, 0 huruf dengan `< 2` contoh kata.
     - `kana_words.json`: ≥ 60 kata per `(script, level)`, 0 duplikat, **0 kata Level 1 mengandung dakuten/yōon/sokuon/`ー`**, **0 kata Level 2 mengandung yōon/sokuon/`ー`**.
     - `grammar_lessons.json`: 25 bab, setiap poin ≥ 3 contoh diagram S-O-P, Bab 8/12/20 memiliki `conjugation-table`.
     - `grammar_questions.json`: ≥ 15 soal/bab untuk seluruh 25 bab, semua 4 tipe ada, 0 jawaban di luar opsi, 0 mismatch panjang chip `reorder`.
     - `vocabulary.json`: ≥ 25 kata/bab untuk Bab 1–25, 0 duplikat murni lintas bab dengan arti sama.
     - `kanji.json` + `apps/web/public/kanjivg/`: ≥ 106 kanji (termasuk `何・語・車・道・家・町`), setiap file SVG eksis, dan jumlah `<path>` pada setiap SVG **sama persis** dengan `stroke_count`.

### Kriteria Selesai (`ISS-06`)
- [x] `npm test` (menjalankan `tsx --test` di `apps/web`) lulus **100% (0 gagal, 0 skipped)**.

---

## ISS-07 — Sinkronisasi Dokumentasi Proyek & Gerbang Verifikasi Akhir

### Pembaruan Dokumen Wajib
1. **[docs/PRD.md](./PRD.md):**
   - Hapus §5.0 (Akun & Peran Admin), perbarui §4 (Ruang Lingkup: tanpa login, penyimpanan lokal `localStorage` via Zustand `persist`), §6 (hapus dependensi backend/MySQL), §7 (Arsitektur menjadi 100% Static SPA di Vercel tanpa Railway/MySQL), tambah Keputusan **D23** di §11 dan entri revisi di §13.
2. **[docs/DATABASE_DESIGN.md](./DATABASE_DESIGN.md) & [docs/API_DOCUMENTATION.md](./API_DOCUMENTATION.md):**
   - Tambahkan banner status di bagian atas bahwa arsitektur telah beralih ke **Static JSON (`apps/web/public/data/`) + `localStorage` (Zustand `persist`)** sesuai `PRD.md` D23, dan dokumentasikan struktur key `localStorage` (`samido_progress_v1`, `samido_srs_v1`, `samido_quiz_history_v1`, `samido_ui_preferences`).
3. **[docs/DEVELOPMENT_PLAN.md](./DEVELOPMENT_PLAN.md) & [README.md](../README.md):**
   - Perbarui panduan setup lokal (kini cukup `npm install` & `npm run dev` — tanpa setup MySQL, tanpa `.env`, tanpa `db:migrate`/`db:seed`) dan panduan deploy statis 1 klik ke Vercel.

### Gerbang Verifikasi Akhir (Wajib Lulus Semua)
Jalankan berurutan di PowerShell 5.1 (pakai `;`, bukan `&&`):

```powershell
npm run typecheck; if ($?) { npm run lint }; if ($?) { npm run build }; if ($?) { npm test }; if ($?) { npm audit --omit=dev }
```

- [x] `npm run typecheck`, `npm run lint`, `npm run build`, dan `npm test` lulus **100% (0 error, 0 warning)**.
- [x] `npm audit --omit=dev` melaporkan **0** kerentanan *high* atau *critical*.
- [x] Audit Lighthouse pada `npm run preview -w apps/web` (`/`, `/kana/hiragana`, `/tata-bahasa/1` — Mobile & Desktop): Performance 95–100 (≥ 85), Accessibility 95–100 (≥ 95), Best Practices 100, dan **0 console/CSP error** (LCP Mobile `/` 777ms, `/kana/hiragana` 761ms, Desktop 210–594ms; `/tata-bahasa/1` Mobile observed LCP 280ms / simulated 4G 2618ms).
- [ ] Uji manual di browser (`http://localhost:5173`, lebar desktop `1280px` & mobile `360px`) — *(Catatan: Chrome remote debugging tidak aktif di mesin saat otomasi; silakan uji langsung pada server dev `http://localhost:5173` yang sudah aktif)*.
