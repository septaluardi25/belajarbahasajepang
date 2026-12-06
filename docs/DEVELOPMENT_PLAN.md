# Rencana Pengembangan (Development Plan): Samido

> **Pembaruan Arsitektur Final (6 Desember 2026 — [PRD.md D23](./PRD.md) & [issue.md](./issue.md) `ISS-01`–`ISS-07`):**
> Seluruh fitur F0–F12 telah selesai dan proyek kini telah dimigrasikan menjadi **100% Static Frontend-Only SPA tanpa login** dengan data materi di `apps/web/public/data/*.json`, 106 SVG KanjiVG di `apps/web/public/kanjivg/`, mesin logika murni di `apps/web/src/lib/`, penyimpanan otomatis di `localStorage` via Zustand `persist`, dan deploy statis ke **Vercel** (`vercel.json`). Folder backend `apps/api/` dan ketergantungan MySQL/Railway telah dihapus; pengembangan lokal cukup menggunakan `npm install` dan `npm run dev`.

| Item | Nilai |
|---|---|
| Produk | **Samido** — Platform Belajar Bahasa Jepang (Nol s.d. JLPT N5) |
| Target Pembaca | Junior Programmer & Model AI Pelaksana |
| Dokumen Terkait | [PRD.md](./PRD.md) · [DESIGN.md](./DESIGN.md) · [DATABASE_DESIGN.md](./DATABASE_DESIGN.md) · [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) |

---

## 1. Aturan Eksekusi untuk Pelaksana (WAJIB)

1. **Urutan ketat**: Kerjakan task sesuai urutan tahap (`F0` → `F13`) dan perhatikan kolom **Dependency (`Depends on`)** pada setiap task. Jangan melompat ke task yang dependency-nya belum terpenuhi.
2. **1 Task = 1 Commit**: Setiap task kecil (`F0.1`, `F0.2`, dst.) diselesaikan dalam satu commit dengan format pesan `F<tahap>.<nomor>: deskripsi singkat`.
3. **Wajib memenuhi Acceptance Criteria**: Sebuah task hanya boleh ditandai selesai (`[x]`) apabila seluruh **Acceptance Criteria** pada task tersebut sudah diverifikasi.
4. **Dilarang menambah library**: Hanya library yang tertulis di [PRD.md §6](./PRD.md) yang boleh di-install.
5. **Keamanan kredensial mutlak**: Jangan pernah menuliskan password, JWT secret, atau `MYSQL_PUBLIC_URL` asli ke kode, `vercel.json`, commit, README, atau chat.

---

## 2. Hasil Audit Kebutuhan & Resolusi Ambiguitas

Berdasarkan pemeriksaan silang atas PRD dan dokumen sebelumnya, berikut adalah potensi ambiguitas/konflik yang ditemukan beserta **keputusan teknis final** yang wajib diikuti:

| # | Temuan Ambiguitas / Potensi Konflik | Keputusan Teknis Final |
|---|---|---|
| A1 | **Detail Kana (`GET /kana/:script/:char`)**: PRD meminta halaman detail huruf dengan pasangan aksara lain (あ ↔ ア), contoh kata, dan catatan huruf mirip (シ/ツ), namun sebelumnya belum ada kolom khusus di tabel `kana` dan belum dirinci kontrak API-nya. | Tabel `kana` di [DATABASE_DESIGN.md](./DATABASE_DESIGN.md) dilengkapi kolom `col_key`, `counterpart_char`, `confusion_note`, dan `examples_json`. Kontrak `GET /api/v1/kana/:script/:char` didokumentasikan penuh di [API_DOCUMENTATION.md §4.2](./API_DOCUMENTATION.md). |
| A2 | **Tombol "Ulangi yang salah" pada Tes**: PRD meminta fitur mengulangi soal yang salah di akhir sesi tes, tetapi payload `POST /quizzes` sebelumnya belum memiliki parameter untuk merujuk sesi lama. | `POST /api/v1/quizzes` di [API_DOCUMENTATION.md §5.1](./API_DOCUMENTATION.md) menerima `config.retryFromSessionId`. Server memvalidasi kepemilikan sesi lama lalu membuat sesi baru yang hanya berisi soal yang dijawab salah. |
| A3 | **Perhitungan Kuota Kartu Baru SRS Harian**: Jika hanya memeriksa `repetitions = 0`, kartu baru yang direview hari ini (`repetitions` naik menjadi `1`) tidak bisa dibedakan dari kartu yang direview kemarin, sehingga kuota harian sulit dihitung akurat. | Tabel `srs_cards` di [DATABASE_DESIGN.md §4.7](./DATABASE_DESIGN.md) memiliki kolom `first_reviewed_at DATETIME NULL` yang diisi saat kartu pertama kali direview. Sisa kuota kartu baru hari ini = `MAX(0, user.daily_new_cards - jumlah kartu dengan first_reviewed_at hari ini WIB)`. |
| A4 | **Penamaan Kolom `meaning_id`**: Akhiran `_id` berisiko disalahpahami oleh junior/AI sebagai *Foreign Key* integer ke tabel lain. | Ditegaskan di [DATABASE_DESIGN.md §1](./DATABASE_DESIGN.md) bahwa `meaning_id` bertipe `VARCHAR(255)` yang menyimpan teks arti dalam **Bahasa Indonesia** (`id` = kode bahasa Indonesia). |
| A5 | **Halaman Fokus Partikel & Konjugasi**: PRD meminta fokus khusus pada 6 partikel dasar (は, が, を, に, で, へ) beserta perbandingannya, serta konjugasi verba & kata sifat, selain daftar Bab 1–25. | Halaman `/tata-bahasa` menyediakan 3 tab: **Per Bab (1–25)**, **Fokus Partikel**, dan **Verba & Kata Sifat**. Endpoint `GET /api/v1/grammar/lessons?topic=particle\|verb\|adjective` mengembalikan poin materi lintas bab sesuai topik. |
| A6 | **Express di Vercel Serverless vs Koneksi DB & Rate Limit**: Memori tidak dibagi antar-instance serverless dan koneksi MySQL bisa habis jika dibuat per request. | Pool `mysql2` dibuat **singleton** di level modul dengan `DB_POOL_LIMIT=3`. Rate limiter login menggunakan store MySQL pada tabel `rate_limits`, bukan memori. |

---

## 3. Spesifikasi Teknis & Arsitektur Direktori Profesional

### 3.1 Struktur Monorepo (`npm workspaces`)
Proyek disusun dengan standar industri: **Feature-Based Architecture** di Frontend (`apps/web`), **Layered Modular Architecture** di Backend (`apps/api`), dan **Domain Contract Package** di `packages/shared`.

#### A. Pohon Direktori Root & `packages/shared`
```text
samido/
├─ api/
│  └─ index.ts                       # Adapter Vercel Serverless Function (export default app dari apps/api)
├─ apps/
│  ├─ web/                           # Aplikasi Frontend (React + Vite + TypeScript)
│  └─ api/                           # Aplikasi Backend (Express + TypeScript + mysql2)
├─ packages/
│  └─ shared/                        # Paket kontrak bersama (@samido/shared)
│     ├─ src/
│     │  ├─ constants/               # Konstanta domain lintas aplikasi
│     │  │  └─ index.ts              # KANA_SCRIPTS, GRAMMAR_TOPICS, KANJI_GROUPS, ERROR_CODES
│     │  ├─ schemas/                 # Skema validasi Zod per domain (Single Source of Truth)
│     │  │  ├─ common.schema.ts      # healthResponseSchema, paginationQuerySchema
│     │  │  ├─ auth.schema.ts        # registerSchema, loginSchema, updateSettingsSchema
│     │  │  ├─ kana.schema.ts        # kanaQuerySchema, kanaSeedSchema
│     │  │  ├─ quiz.schema.ts        # createQuizSchema, submitAnswerSchema, quizHistoryQuerySchema
│     │  │  ├─ grammar.schema.ts     # grammarContentBlockSchema, grammarQuestionSeedSchema
│     │  │  ├─ vocab-kanji.schema.ts # vocabQuerySchema, kanjiQuerySchema, kanjiSeedSchema
│     │  │  ├─ srs.schema.ts         # addSrsDeckSchema, submitSrsReviewSchema
│     │  │  └─ progress.schema.ts    # updateProgressSchema
│     │  ├─ types/                   # Tipe DTO & amplop respons API
│     │  │  └─ api.types.ts          # ApiResponse<T>, ApiErrorResponse, PaginatedData<T>
│     │  └─ index.ts                 # Barrel export publik (@samido/shared)
│     ├─ package.json
│     └─ tsconfig.json
├─ docs/
│  ├─ design/                        # Hasil ekspor layar & aset referensi Google Stitch
│  ├─ PRD.md
│  ├─ DESIGN.md
│  ├─ DATABASE_DESIGN.md
│  ├─ API_DOCUMENTATION.md
│  └─ DEVELOPMENT_PLAN.md
├─ vercel.json
├─ .gitignore
└─ package.json                      # Root workspace orchestrator
```

#### B. Struktur Direktori Backend (`apps/api`) — *Layered Modular Architecture*
```text
apps/api/
├─ migrations/                       # File DDL SQL bernomor urut (dieksekusi berurutan, immutable)
│  ├─ 001_init.sql
│  ├─ 002_auth.sql
│  ├─ 003_kana.sql
│  ├─ 004_quiz_kana.sql
│  ├─ 005_grammar.sql
│  ├─ 006_grammar_questions.sql
│  └─ 007_vocab_kanji_srs.sql
├─ seed/                             # Data materi JSON (divalidasi Zod sebelum masuk DB)
│  ├─ kana.json
│  ├─ kana_words.json
│  ├─ grammar_lessons.json
│  ├─ grammar_questions.json
│  ├─ vocabulary.json
│  └─ kanji.json
├─ scripts/                          # Script CLI (dijalankan manual, bukan saat startup serverless)
│  ├─ migrate.ts                     # Runner migrasi SQL
│  └─ seed.ts                        # Runner seeding idempoten
├─ src/
│  ├─ config/                        # Konfigurasi aplikasi tervalidasi
│  │  ├─ env.ts                      # Parsing & validasi process.env dengan Zod
│  │  ├─ cors.ts                     # Konfigurasi CORS allowlist
│  │  └─ cookie.ts                   # Opsi cookie refresh token (httpOnly, Secure, SameSite)
│  ├─ db/                            # Lapisan koneksi database
│  │  ├─ pool.ts                     # Singleton pool mysql2/promise (DB_POOL_LIMIT=3)
│  │  └─ tx.ts                       # Helper transaksi database (withTransaction)
│  ├─ middleware/                    # Express middleware lintas modul
│  │  ├─ validate.ts                 # Validasi req.{body,query,params} dengan Zod
│  │  ├─ require-auth.ts             # Verifikasi Bearer JWT wajib
│  │  ├─ require-role.ts             # Guard otorisasi peran (mis. requireRole('admin'))
│  │  ├─ optional-auth.ts            # Parsing Bearer JWT opsional (untuk halaman publik dengan status progres)
│  │  ├─ rate-limit.ts               # MySQL-backed Store untuk express-rate-limit
│  │  ├─ not-found.ts                # Handler 404 JSON
│  │  └─ error-handler.ts            # Handler error terpusat (sensor stack trace di production)
│  ├─ lib/                           # Utilitas murni & algoritma inti (memiliki unit test *.test.ts)
│  │  ├─ app-error.ts                # Kelas AppError(statusCode, code, message, details)
│  │  ├─ logger.ts                   # Structured logger dengan redaksi key sensitif (+ logger.test.ts)
│  │  ├─ tokens.ts                   # Sign/verify JWT & SHA-256 hash (+ tokens.test.ts)
│  │  ├─ romaji-normalize.ts         # Normalisasi jawaban romaji/kana (+ romaji-normalize.test.ts)
│  │  └─ sm2.ts                      # Algoritma SRS SM-2 (+ sm2.test.ts)
│  ├─ types/
│  │  └─ express.d.ts                # Augmentasi Express.Request (req.user)
│  ├─ modules/                       # Modul domain vertikal (routes -> controller -> service -> repo)
│  │  ├─ health/                     # health.routes.ts, health.controller.ts
│  │  ├─ auth/                       # auth.routes.ts, auth.controller.ts, auth.service.ts, auth.repo.ts
│  │  ├─ users/                      # users.routes.ts, users.controller.ts, users.service.ts, users.repo.ts
│  │  ├─ kana/                       # kana.routes.ts, kana.controller.ts, kana.service.ts, kana.repo.ts
│  │  ├─ quiz/                       # quiz.routes.ts, quiz.controller.ts, quiz.service.ts, quiz.repo.ts, quiz.test.ts
│  │  ├─ grammar/                    # grammar.routes.ts, grammar.controller.ts, grammar.service.ts, grammar.repo.ts
│  │  ├─ vocabulary/                 # vocabulary.routes.ts, vocabulary.controller.ts, vocabulary.service.ts, vocabulary.repo.ts
│  │  ├─ kanji/                      # kanji.routes.ts, kanji.controller.ts, kanji.service.ts, kanji.repo.ts
│  │  ├─ srs/                        # srs.routes.ts, srs.controller.ts, srs.service.ts, srs.repo.ts
│  │  └─ progress/                   # progress.routes.ts, progress.controller.ts, progress.service.ts, progress.repo.ts
│  ├─ routes.ts                      # Registrasi seluruh router modul di bawah prefix /api/v1
│  ├─ app.ts                         # Pembuatan instance Express (TANPA app.listen)
│  └─ server.ts                      # Entry point lokal: memanggil app.listen(env.PORT)
├─ .env.example
├─ package.json
└─ tsconfig.json
```

#### C. Struktur Direktori Frontend (`apps/web`) — *Feature-Based Architecture*
```text
apps/web/
├─ public/
│  └─ kanjivg/                       # File SVG urutan goresan KanjiVG (0XXXX.svg)
├─ src/
│  ├─ app/                           # Lapisan perakitan aplikasi (Application Shell)
│  │  ├─ App.tsx                     # Root component
│  │  ├─ router.tsx                  # Konfigurasi React Router + React.lazy per halaman
│  │  ├─ providers.tsx               # QueryClientProvider, Toaster (sonner), AuthBootstrap
│  │  └─ layouts/
│  │     ├─ AppLayout.tsx            # Rail navigasi kiri (desktop web) + Bottom bar 5 item (mobile web browser) + Footer
│  │     ├─ AuthLayout.tsx           # Layout fokus halaman Masuk & Daftar
│  │     └─ QuizFocusLayout.tsx      # Layout fokus pengerjaan tes & review SRS
│  ├─ components/                    # Komponen bersama lintas fitur (DILARANG mengimpor dari features/*)
│  │  ├─ ui/                         # Primitif shadcn/ui (button, card, input, tabs, dialog, badge, dll.)
│  │  ├─ common/                     # Komponen infrastruktur UI umum
│  │  │  ├─ RequireAuth.tsx          # Route guard halaman wajib login
│  │  │  ├─ ErrorBoundary.tsx        # Penangkap error render
│  │  │  ├─ LoadingState.tsx         # Skeleton / indikator muat bertema kertas
│  │  │  ├─ EmptyState.tsx           # Tampilan data kosong
│  │  │  └─ PageHeader.tsx           # Header halaman editorial (penomoran gaya buku)
│  │  └─ japanese/                   # Komponen UI khusus domain Bahasa Jepang
│  │     ├─ GenkoGrid.tsx            # Kotak latihan menulis genkō yōshi dengan garis bantu silang
│  │     ├─ HankoStamp.tsx           # Stempel merah Shu bertuliskan 正 (benar)
│  │     ├─ AudioButton.tsx          # Tombol pengucapan Web Speech API (ja-JP)
│  │     └─ FuriganaText.tsx         # Komponen <ruby lang="ja"> dengan kontrol tampil/sembunyi
│  ├─ features/                      # Modul fitur mandiri (tiap fitur memiliki api/, components/, pages/)
│  │  ├─ home/                       # pages/{HomePage.tsx, AttributionPage.tsx, NotFoundPage.tsx}
│  │  ├─ auth/                       # api/, components/, pages/{LoginPage.tsx, RegisterPage.tsx}
│  │  ├─ kana/                       # api/, components/{GojuonGrid.tsx, ConfusionNoteCard.tsx}, pages/{KanaListPage.tsx, KanaDetailPage.tsx}
│  │  ├─ kana-test/                  # api/, components/, pages/{KanaQuizSetupPage.tsx, KanaQuizSessionPage.tsx, KanaQuizResultPage.tsx}
│  │  ├─ grammar/                    # api/, components/{SentenceDiagram.tsx, ConjugationTable.tsx, ParticleComparison.tsx}, pages/{GrammarListPage.tsx, GrammarDetailPage.tsx}
│  │  ├─ grammar-test/               # api/, components/{ParticleQuestion.tsx, ConjugationQuestion.tsx, ReorderQuestion.tsx, McqQuestion.tsx}, pages/{GrammarQuizSetupPage.tsx, GrammarQuizSessionPage.tsx, GrammarQuizResultPage.tsx}
│  │  ├─ vocabulary/                 # api/, components/, pages/{VocabListPage.tsx, VocabChapterPage.tsx}
│  │  ├─ kanji/                      # api/, components/{KanjiStrokeViewer.tsx, KanjiCard.tsx}, pages/{KanjiListPage.tsx, KanjiDetailPage.tsx, OnyomiKunyomiPage.tsx}
│  │  ├─ srs/                        # api/, components/{FlashcardView.tsx, SrsGradeBar.tsx}, pages/{SrsReviewPage.tsx}
│  │  └─ dashboard/                  # api/, components/{NextActionCard.tsx, QuizHistoryTable.tsx}, pages/{DashboardPage.tsx, QuizHistoryPage.tsx}
│  ├─ lib/                           # Utilitas murni & klien jaringan
│  │  ├─ api-client.ts               # Wrapper fetch + single-flight auto-refresh 401
│  │  ├─ query-keys.ts               # Factory queryKey TanStack Query terpusat
│  │  ├─ tts.ts                      # Engine Web Speech API (ja-JP)
│  │  ├─ furigana.ts                 # Parser {漢字|かんじ} -> token ruby
│  │  └─ utils.ts                    # Helper cn() (clsx + tailwind-merge)
│  ├─ stores/                        # State global Zustand
│  │  ├─ auth.store.ts               # Access token & profil user (in-memory, TANPA persist)
│  │  ├─ quiz.store.ts               # State sesi tes aktif
│  │  └─ preference.store.ts         # Preferensi furigana & romaji (persist ke localStorage)
│  ├─ styles/
│  │  └─ globals.css                 # CSS variables tema "Kertas & Tinta" + import @fontsource
│  ├─ main.tsx
│  └─ vite-env.d.ts
├─ .env.example
├─ index.html
├─ package.json
├─ tsconfig.json
└─ vite.config.ts
```

#### D. Aturan Arsitektur, Konvensi Penamaan & Batas Impor (*Import Boundaries*)
1. **Arah Ketergantungan Paket (*Package Dependency Rule*)**:
   - `packages/shared` adalah paket paling dasar; **dilarang** mengimpor apa pun dari `apps/web` atau `apps/api`.
   - `apps/web` dan `apps/api` hanya berbagi kode melalui `@samido/shared`.
   - Hanya `api/index.ts` di root yang boleh mengimpor `apps/api/src/app.ts` untuk keperluan bundling Vercel Serverless Function.
2. **Aturan Lapisan Backend (`routes → controller → service → repo → db/pool`)**:
   - `*.routes.ts`: Hanya mendefinisikan endpoint, memasang middleware (`requireAuth`, `optionalAuth`, `validate`), dan memanggil `controller`.
   - `*.controller.ts`: Membaca data dari `req`, memanggil `service`, dan mengirim `res.status(...).json({ data })`. **Dilarang menulis query SQL atau logika bisnis di sini.**
   - `*.service.ts`: Menjalankan logika bisnis dan melempar `AppError` bila aturan bisnis dilanggar. **Dilarang mengimpor `Request`/`Response` Express.**
   - `*.repo.ts`: Satu-satunya tempat yang memanggil `pool.execute(sql, params)`. Semua query **wajib** memakai parameter `?` (*prepared statement*).
3. **Aturan Isolasi Fitur Frontend**:
   - Komponen di `src/components/{ui,common,japanese}` bersifat *reusable* dan **dilarang** mengimpor dari `src/features/*`.
   - Satu folder fitur (`src/features/<nama-fitur>`) **dilarang** mengimpor komponen internal dari fitur lain. Jika sebuah komponen dibutuhkan oleh dua fitur berbeda, pindahkan ke `src/components/common/` atau `src/components/japanese/`.
4. **Konvensi Penamaan File**:
   - Komponen React: `PascalCase.tsx` (mis. `SentenceDiagram.tsx`, `GenkoGrid.tsx`).
   - Modul backend, hook, store, dan utilitas non-komponen: `kebab-case.ts` dengan akhiran peran yang eksplisit (`*.routes.ts`, `*.controller.ts`, `*.service.ts`, `*.repo.ts`, `*.schema.ts`, `*.store.ts`, `*.test.ts`).

### 3.2 Environment Variables
- **`apps/api/.env.example`** (hanya nilai dummy yang boleh di-commit):
  ```ini
  NODE_ENV=development
  PORT=3000
  DATABASE_URL=mysql://user:change_me@localhost:3306/samido
  DB_POOL_LIMIT=3
  JWT_ACCESS_SECRET=change_me_min_32_chars_random_string
  JWT_REFRESH_SECRET=change_me_other_32_chars_random_string
  JWT_ACCESS_TTL=15m
  JWT_REFRESH_TTL=7d
  BCRYPT_ROUNDS=12
  CORS_ORIGIN=http://localhost:5173
  ADMIN_USERNAME=admin_change_me
  ADMIN_PASSWORD=change_me_admin_min_8_chars
  ADMIN_DISPLAY_NAME=Admin Samido
  ```
- **`apps/web/.env.example`**:
  ```ini
  VITE_API_BASE_URL=/api/v1
  ```
- **Konfigurasi `vercel.json` di root**:
  ```json
  {
    "$schema": "https://openapi.vercel.sh/vercel.json",
    "regions": ["sin1"],
    "rewrites": [
      { "source": "/api/(.*)", "destination": "/api" },
      { "source": "/((?!api/).*)", "destination": "/index.html" }
    ]
  }
  ```

### 3.3 Spesifikasi Algoritma Inti

#### A. Normalisasi Jawaban Romaji (`apps/api/src/lib/romaji-normalize.ts`)
1. `trim()`, ubah ke huruf kecil, hapus spasi dan tanda hubung (`-`).
2. Ubah makron vokal panjang: `ā→aa`, `ī→ii`, `ū→uu`, `ē→ee`, `ō→ou`.
3. Sebelum konversi ke kana, ubah `m` yang diikuti `b`, `p`, atau `m` menjadi `n` (Hepburn tradisional: `shimbun` → `shinbun`), dan ubah `n` tunggal di akhir kata menjadi `nn` agar `wanakana.toHiragana` mengubahnya menjadi `ん`.
4. Konversi input pengguna dan kunci jawaban ke hiragana menggunakan `wanakana.toHiragana()`. Ini otomatis menyamakan varian Hepburn/Kunrei (`shi/si`, `tsu/tu`, `chi/ti`, `fu/hu`, `ji/zi`).
5. Untuk kata yang mengandung vokal panjang `o` (`おう` / `おお`) atau tanda panjang katakana (`ー`), normalkan tanda `ー` menjadi vokal dari suku kata sebelumnya (mis. `コーヒー` → `こおひい`) dan samakan `おう` dengan `おお` pada posisi vokal panjang.

| Kunci | Input yang Wajib Diterima (`true`) | Input yang Wajib Ditolak (`false`) |
|---|---|---|
| `しんぶん` | `shinbun`, `sinbun`, `shimbun`, `shinnbun` | `shibun`, `shinbu` |
| `つくえ` | `tsukue`, `tukue` | `sukue` |
| `コーヒー` | `koohii`, `kōhī`, `kouhii` | `kohii`, `kohi` |
| `きっぷ` | `kippu` | `kipu` |
| `ちず` | `chizu`, `tizu` | `shizu` |

#### B. Algoritma SRS SM-2 (`apps/api/src/lib/sm2.ts`)
Pemetaan tombol penilaian:
- **Lupa** (`again`) → `q = 0`
- **Sulit** (`hard`) → `q = 3`
- **Ingat** (`good`) → `q = 4`
- **Mudah** (`easy`) → `q = 5`

Rumus perhitungan:
```text
Jika q < 3:
  repetitions = 0
  interval_days = 1
Selain itu (q >= 3):
  Jika repetitions == 0: interval_days = 1
  Jika repetitions == 1: interval_days = 6
  Selain itu:            interval_days = ROUND(interval_days * ease_factor)
  repetitions = repetitions + 1

ease_factor = MAX(1.30, ROUND(ease_factor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)), 2))
due_at = NOW() + INTERVAL interval_days DAY
```

#### C. Skema JSON Konten Tata Bahasa (`content_json` di `grammar_points`)
```json
[
  { "type": "text", "md": "Partikel **を** menandai objek langsung dari kata kerja transitif." },
  { "type": "pattern", "value": "Kata Benda (Objek) を Kata Kerja (ます)" },
  {
    "type": "example",
    "jp": [
      { "t": "{私|わたし}", "role": "S" },
      { "t": "は", "role": "particle" },
      { "t": "パン", "role": "O" },
      { "t": "を", "role": "particle" },
      { "t": "{食|た}べます", "role": "P" }
    ],
    "romaji": "watashi wa pan o tabemasu",
    "id": [
      { "t": "Saya", "role": "S" },
      { "t": "makan", "role": "P" },
      { "t": "roti", "role": "O" }
    ]
  },
  {
    "type": "comparison",
    "title": "Perbedaan に vs で untuk Tempat",
    "leftLabel": "に (Keberadaan / Tujuan)",
    "rightLabel": "で (Tempat Aksi Berlangsung)",
    "rows": [
      { "left": "きょうとに います (Ada di Kyoto)", "right": "きょうとで はたらきます (Bekerja di Kyoto)" }
    ]
  },
  {
    "type": "conjugation-table",
    "word": "{食|た}べる",
    "group": "Grup II (Ichidan)",
    "meaning_id": "makan",
    "forms": {
      "dictionary": "{食|た}べる",
      "masu": "{食|た}べます",
      "masen": "{食|た}べません",
      "mashita": "{食|た}べました",
      "masendeshita": "{食|た}べませんでした",
      "te": "{食|た}べて",
      "ta": "{食|た}べた"
    }
  }
]
```

### 3.4 Rute Frontend (`apps/web`)
| Path | Halaman | Akses |
|---|---|---|
| `/` | Beranda editorial | Publik |
| `/masuk`, `/daftar` | Login & Registrasi (redirect ke `/dasbor` bila sudah login) | Publik |
| `/kana/:script` | Tabel Gojūon & Huruf Turunan (`hiragana` / `katakana`) | Publik |
| `/kana/:script/:char` | Detail Huruf Kana (grid genkō yōshi, audio, contoh, huruf mirip) | Publik |
| `/tes/kana` | Pengaturan Sesi Tes Kana | Wajib Login |
| `/tes/kana/:id` | Sesi Pengerjaan Tes Kana | Wajib Login |
| `/tes/kana/:id/hasil` | Hasil Tes Kana & Tombol "Ulangi yang Salah" | Wajib Login |
| `/tata-bahasa` | Daftar Bab 1–25, Tab Fokus Partikel, Tab Verba & Kata Sifat | Publik |
| `/tata-bahasa/:bab` | Detail Pelajaran Bab + Diagram S-O-P vs S-P-O | Publik |
| `/tes/tata-bahasa` | Pengaturan Sesi Tes Tata Bahasa | Wajib Login |
| `/tes/tata-bahasa/:id` | Sesi Pengerjaan Tes Tata Bahasa (4 tipe soal) | Wajib Login |
| `/tes/tata-bahasa/:id/hasil` | Hasil Tes Tata Bahasa, Skor per Topik & Rekomendasi Bab | Wajib Login |
| `/kosakata` | Daftar Bab Kosakata | Publik |
| `/kosakata/:bab` | Kosakata Bab + Tombol "Tambahkan ke Hafalan" | Publik (Tambah SRS wajib login) |
| `/kanji` | Daftar Kanji N5 per Kelompok Bertahap | Publik |
| `/kanji/onyomi-kunyomi` | Penjelasan Konsep Onyomi vs Kunyomi & Okurigana | Publik |
| `/kanji/:char` | Detail Kanji + Animasi Urutan Goresan KanjiVG | Publik |
| `/hafalan` | Sesi Review Kartu Flash SRS Harian | Wajib Login |
| `/dasbor` | Ringkasan Progres & Rekomendasi Langkah Berikutnya | Wajib Login |
| `/riwayat` | Tabel Riwayat Skor (TanStack Table, sort & paginasi server) | Wajib Login |
| `/atribusi` | Lisensi & Atribusi (KanjiVG CC BY-SA 3.0, KANJIDIC2 CC BY-SA 4.0) | Publik |
| `*` | Halaman 404 | Publik |

---

## 4. Peta Ketergantungan Tahap (Phase Dependency Graph)

> **Prinsip Urutan (*Localhost-First, Cloud Deployment Last*):**
> Seluruh pengembangan database, backend, frontend, dan kelima fitur (`F2` s.d. `F12`) dibangun dan diverifikasi menggunakan **MySQL 8 di `localhost:3306`**. Setup dan deployment ke **Railway (MySQL) & Vercel (Frontend + Serverless Express)** dilakukan pada **tahap paling akhir (`F13`)** setelah seluruh aplikasi selesai dan stabil di lokal.

```mermaid
flowchart TD
  F0["F0: Persiapan Monorepo & Keamanan (SELESAI)"] --> F1["F1: Desain UI di Google Stitch"]
  F0 --> F2["F2: Database MySQL Localhost & Backend Inti"]
  F2 --> F3["F3: Autentikasi & Keamanan Sesi Backend"]
  F1 --> F4["F4: Frontend Shell, Design Token & Auth UI"]
  F3 --> F4
  F4 --> F5["F5: Fitur 1 — Belajar Hiragana & Katakana"]
  F5 --> F6["F6: Fitur 2 — Tes Membaca Kata Kana"]
  F6 --> F7["F7: Fitur 3 — Mesin Tata Bahasa & Bab 1–5"]
  F7 --> F8["F8: Fitur 4 — Tes Tata Bahasa (Bab 1–5)"]
  F8 --> F9["F9: Konten Tata Bahasa & Soal Bab 6–25"]
  F9 --> F10["F10: Fitur 5 — Kosakata, KanjiVG & SRS SM-2"]
  F10 --> F11["F11: Dashboard Progres & Rekomendasi"]
  F11 --> F12["F12: Hardening Lokal, Audit Aksesibilitas & README"]
  F12 --> F13["F13: Deployment Akhir ke Railway & Vercel Production"]
```
> **Catatan Paralelisme:** **F1** (Desain UI di Stitch) dapat dikerjakan paralel dengan **F2** dan **F3** (Backend di `localhost`), namun harus selesai sebelum **F4** (Frontend Shell & Auth UI) dimulai.

---

## 5. Daftar Cek (Checklist) Task, Dependency, dan Acceptance Criteria

> **Cara menggunakan checklist ini:**
> 1. Centang sub-item **Kriteria (`- [x]`)** satu per satu setelah diverifikasi di `localhost`.
> 2. Centang task utama (`- [x] **F2.1** ...`) hanya setelah **semua** sub-item kriterianya tercentang dan sudah di-commit (`1 task = 1 commit`).
> 3. Centang seluruh item **Kriteria Selesai Tahap** sebelum berpindah ke tahap berikutnya.

---

### Tahap F0: Persiapan Monorepo & Keamanan Kredensial
**Mulai jika:** Dokumen perencanaan (`PRD.md`, `DESIGN.md`, `DATABASE_DESIGN.md`, `API_DOCUMENTATION.md`, `DEVELOPMENT_PLAN.md`) tersedia.

- [x] **F0.1 — Inisialisasi Git & verifikasi `.gitignore` root** *(Depends on: —)*
  - [x] Kriteria: `.gitignore` di root mengecualikan `.env`, `.env.*`, `!.env.example`, `.vercel/`, `.railway/`, `*.pem`, `*.key`, dump SQL, `dist/`, dan `node_modules/`.
  - [x] Kriteria: Perintah `git check-ignore -v .env apps/api/.env apps/web/.env` menampilkan aturan `.gitignore` yang cocok untuk ketiga path.
- [x] **F0.2 — Buat `package.json` root monorepo** *(Depends on: F0.1)*
  - [x] Kriteria: `package.json` memiliki `"private": true`, `"workspaces": ["apps/*", "packages/*"]`, serta script `dev`, `build`, `typecheck`, `lint`, dan `test`.
  - [x] Kriteria: `npm install` di root selesai dengan exit code 0.
- [x] **F0.3 — Scaffold `packages/shared` (TypeScript + `zod`)** *(Depends on: F0.2)*
  - [x] Kriteria: Paket `@samido/shared` mengekspor skema dasar `healthResponseSchema`.
  - [x] Kriteria: `npm run typecheck -w packages/shared` lulus tanpa error.
- [x] **F0.4 — Scaffold `apps/web` dengan Vite `react-ts`** *(Depends on: F0.3)*
  - [x] Kriteria: `apps/web` berhasil mengimpor `healthResponseSchema` dari `@samido/shared`.
  - [x] Kriteria: `npm run dev -w apps/web` berjalan di `localhost:5173` dan `npm run typecheck -w apps/web` lulus.
- [x] **F0.5 — Scaffold `apps/api` (Express + TypeScript + `tsx`)** *(Depends on: F0.3)*
  - [x] Kriteria: Terpisah antara `src/app.ts` (tanpa `app.listen`) dan `src/server.ts` (memanggil `app.listen`).
  - [x] Kriteria: `curl http://localhost:3000/api/v1/health` mengembalikan HTTP 200 `{ "data": { "ok": true } }`.
- [x] **F0.6 — Konfigurasi TypeScript strict & ESLint di seluruh workspace** *(Depends on: F0.4, F0.5)*
  - [x] Kriteria: `tsconfig.json` menggunakan `"strict": true` dan `"noUncheckedIndexedAccess": true` di ketiga workspace.
  - [x] Kriteria: `npm run typecheck` dan `npm run lint` dari root lulus dengan 0 error.
- [x] **F0.7 — Buat file `.env.example` dan `.env` lokal** *(Depends on: F0.5)*
  - [x] Kriteria: `apps/api/.env.example` dan `apps/web/.env.example` hanya berisi nilai dummy (`change_me`).
  - [x] Kriteria: File `.env.example` ter-track git, sedangkan `git status` tidak menampilkan file `.env`.
- [x] **F0.8 — Atur Vite dev server proxy `/api`** *(Depends on: F0.4, F0.5)*
  - [x] Kriteria: `apps/web/vite.config.ts` meneruskan `/api` ke `http://localhost:3000`.
  - [x] Kriteria: Pemanggilan `fetch('/api/v1/health')` dari browser `localhost:5173` mengembalikan JSON `{ "data": { "ok": true } }`.
- [x] **F0.9 — Buat commit fondasi awal** *(Depends on: F0.1–F0.8)*
  - [x] Kriteria: `git diff --cached --name-only` bersih dari `.env`, `node_modules`, dan kredensial apa pun.

**Kriteria Selesai Tahap F0 (Exit Criteria):**
- [x] `npm run typecheck && npm run lint` lulus dari root.
- [x] Web dan API terhubung lewat proxy lokal.
- [x] Checklist Kredensial (§6.2) lulus.

---

### Tahap F1: Desain UI di Google Stitch ("Kertas & Tinta")
**Mulai jika:** Seluruh Kriteria Selesai Tahap F0 tercentang *(dapat berjalan paralel dengan F2 & F3)*.

- [x] **F1.1 — Buat design system di Google Stitch dari `DESIGN.md`** *(Depends on: F0.9)*
  - [x] Kriteria: Palet warna Washi (`#F5F0E6`), Kinari (`#FBF8F2`), Sumi (`#1F1B16`), Nezumi (`#6B635A`), Hai (`#D9D0C1`), Shu (`#B5432A`), Matcha (`#5E6E3A`), Kincha (`#B07A1E`), dan Beni-cha (`#8E2F25`) terdaftar sesuai `DESIGN.md` §3.
  - [x] Kriteria: Tipografi menggunakan Noto Serif JP (display karakter Jepang) dan Noto Sans JP (UI & teks isi), radius 4–6px, border 1px Hai.
- [x] **F1.2 — Generate seluruh layar P0 untuk website tampilan mobile (`360px`–`390px`) & desktop (`1280px`)** *(Depends on: F1.1)*
  - [x] Kriteria: Tersedia layar website (desktop & mobile web browser, bukan native app) untuk Beranda, Masuk/Daftar, Dasbor, Tabel & Detail Kana, Tes Kana, Bab Tata Bahasa (diagram S-O-P), Tes Tata Bahasa, Detail Kanji (animasi goresan), dan Sesi Hafalan SRS.
- [x] **F1.3 — Audit aturan Anti-"AI Slop" & simpan referensi desain** *(Depends on: F1.2)*
  - [x] Kriteria: 0 warna biru/ungu/neon, 0 gradien/glassmorphism, 0 ilustrasi stok klise.
  - [x] Kriteria: Hasil ekspor referensi disimpan di `docs/design/` dan disetujui stakeholder.

**Kriteria Selesai Tahap F1 (Exit Criteria):**
- [x] Seluruh layar P0 disetujui stakeholder dan siap diacu pada tahap F4.

---

### Tahap F2: Database MySQL Localhost & Backend Inti
**Mulai jika:** Seluruh Kriteria Selesai Tahap F0 tercentang.

- [x] **F2.1 — Buat database MySQL 8 lokal (`samido`) di `localhost:3306`** *(Depends on: F0.9)*
  - [x] Kriteria: Database `samido` dibuat di MySQL lokal dengan `CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci`.
  - [x] Kriteria: `DATABASE_URL` di `apps/api/.env` lokal diarahkan ke MySQL `localhost:3306/samido` dan `git status` tetap bersih dari `.env`.
- [x] **F2.2 — Buat validasi environment variables (`apps/api/src/config/env.ts`)** *(Depends on: F2.1)*
  - [x] Kriteria: Seluruh variabel di §3.2 divalidasi dengan Zod saat startup.
  - [x] Kriteria: Jika ada variabel wajib yang kosong, server berhenti dengan mencetak **nama variabel saja** (tanpa mencetak nilai secret).
- [x] **F2.3 — Buat singleton pool `mysql2/promise` (`apps/api/src/db/pool.ts`) & helper transaksi (`tx.ts`)** *(Depends on: F2.1, F2.2)*
  - [x] Kriteria: Pasang dependency `mysql2`; pool dibuat sekali di level modul dengan `connectionLimit: env.DB_POOL_LIMIT` (default 3) dan `enableKeepAlive: true`.
  - [x] Kriteria: `GET /api/v1/health` menjalankan `SELECT 1` ke MySQL `localhost` dan mengembalikan `{ "data": { "ok": true, "db": true } }`.
- [x] **F2.4 — Buat logger dengan sensor kredensial (`apps/api/src/lib/logger.ts`) & `AppError` (`app-error.ts`)** *(Depends on: F2.2)*
  - [x] Kriteria: Logger otomatis menyensor key `password`, `password_hash`, `ADMIN_PASSWORD`, `token`, `accessToken`, `refreshToken`, `authorization`, `cookie`, dan `DATABASE_URL` menjadi `"[REDACTED]"`.
  - [x] Kriteria: Unit test `node:test` (`npm test -w apps/api`) membuktikan penyensoran bekerja pada objek bersarang.
- [x] **F2.5 — Pasang middleware keamanan & parser Express (`helmet`, `cors`, `cookie-parser`)** *(Depends on: F2.4)*
  - [x] Kriteria: Terpasang `helmet`, `cors` (`credentials: true`, origin dari env), `cookie-parser`, `express.json({ limit: "100kb" })`, dan `app.set("trust proxy", 1)`.
  - [x] Kriteria: Respons API menyertakan header `X-Content-Type-Options: nosniff`.
- [x] **F2.6 — Buat middleware `validate(schema)`, `errorHandler`, dan `notFound` (404 JSON)** *(Depends on: F2.5)*
  - [x] Kriteria: Request tidak valid mengembalikan HTTP 400 dengan format `{ "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [...] } }`.
  - [x] Kriteria: Path `/api/v1/tidak-ada` mengembalikan HTTP 404 JSON; error 500 saat `NODE_ENV=production` tidak membocorkan stack trace.
- [x] **F2.7 — Buat runner migrasi SQL (`scripts/migrate.ts`) & `001_init.sql`** *(Depends on: F2.3)*
  - [x] Kriteria: `npm run db:migrate -w apps/api` membuat tabel `schema_migrations` di MySQL `localhost` dan mencatat file yang sudah dieksekusi.
  - [x] Kriteria: Menjalankan `db:migrate` dua kali berturut-turut tidak error dan tidak mengeksekusi ulang migrasi yang sama.
- [x] **F2.8 — Buat kerangka script seed (`scripts/seed.ts`) dengan validasi Zod** *(Depends on: F2.7)*
  - [x] Kriteria: Script memvalidasi file JSON seed dengan skema Zod sebelum melakukan `INSERT ... ON DUPLICATE KEY UPDATE`.
  - [x] Kriteria: Menjalankan `npm run db:seed -w apps/api` dua kali tidak menggandakan data.

**Kriteria Selesai Tahap F2 (Exit Criteria):**
- [x] MySQL `localhost` terhubung dan `/api/v1/health` mengembalikan `{ "data": { "ok": true, "db": true } }`.
- [x] Migrasi (`db:migrate`), seed (`db:seed`), dan unit test (`npm test -w apps/api`) berjalan lulus di lokal.
- [x] Gerbang Umum (§6.1) lulus.

---

### Tahap F3: Autentikasi & Keamanan Sesi Backend
**Mulai jika:** Seluruh Kriteria Selesai Tahap F2 tercentang.

- [x] **F3.1 — Buat migrasi `002_auth.sql` (`users`, `refresh_tokens`, `rate_limits`)** *(Depends on: F2.7)*
  - [x] Kriteria: DDL sesuai `DATABASE_DESIGN.md` §4.2 dan berhasil dijalankan ke MySQL `localhost` lewat `db:migrate`.
- [x] **F3.2 — Buat skema Zod auth & settings (`packages/shared/src/schemas/auth.schema.ts`)** *(Depends on: F3.1)*
  - [x] Kriteria: Tersedia `registerSchema`, `loginSchema`, dan `updateSettingsSchema` (`dailyNewCards` `5..30`, `showFurigana`, `showRomaji`).
  - [x] Kriteria: Unit test memverifikasi password < 8 karakter dan `dailyNewCards` di luar `5..30` ditolak.
- [x] **F3.3 — Implementasikan utilitas JWT & hash refresh token (`lib/tokens.ts`)** *(Depends on: F3.2)*
  - [x] Kriteria: Pasang `jsonwebtoken` & `bcrypt` (+ `@types/*`); access token & refresh token memakai secret berbeda; refresh token di-hash dengan SHA-256 (64 karakter hex) sebelum disimpan ke DB.
  - [x] Kriteria: Cookie `samido_rt` diset dengan flag `HttpOnly; SameSite=Strict; Path=/api/v1/auth` (+ `Secure` saat `NODE_ENV=production`).
- [x] **F3.4 — Implementasikan `POST /api/v1/auth/register` (`modules/auth/`)** *(Depends on: F3.3)*
  - [x] Kriteria: Password di-hash dengan bcrypt (`BCRYPT_ROUNDS=12`); email duplikat mengembalikan `409 EMAIL_TAKEN`.
  - [x] Kriteria: Registrasi sukses mengembalikan `201`, `accessToken`, objek `user` (tanpa `password_hash`), dan cookie `samido_rt`.
- [x] **F3.5 — Implementasikan MySQL store untuk `express-rate-limit` pada login (`middleware/rate-limit.ts`)** *(Depends on: F3.1)*
  - [x] Kriteria: Rate limit disimpan di tabel `rate_limits` dengan kunci `login:<ip>:<email>` (maksimal 5 gagal per 15 menit).
  - [x] Kriteria: Percobaan login salah ke-6 mengembalikan HTTP `429 RATE_LIMITED`.
- [x] **F3.6 — Implementasikan `POST /auth/login`, `POST /auth/refresh`, dan `POST /auth/logout`** *(Depends on: F3.4, F3.5)*
  - [x] Kriteria: Pesan gagal login selalu `"Email atau password salah"` (`401 INVALID_CREDENTIALS`).
  - [x] Kriteria: Setiap `/auth/refresh` mencabut token lama dan menerbitkan token baru dalam `family_id` yang sama.
  - [x] Kriteria: Jika refresh token yang sudah dicabut dipakai ulang (*token reuse*), seluruh token dalam `family_id` tersebut dicabut dan server membalas `401`.
- [x] **F3.7 — Implementasikan middleware `requireAuth`, `optionalAuth`, `requireRole`, `GET /auth/me`, dan `PATCH /users/me/settings`** *(Depends on: F3.6)*
  - [x] Kriteria: Request ke `/auth/me` tanpa Bearer token valid mengembalikan `401 UNAUTHORIZED`; middleware `requireRole('admin')` menolak akun `student` dengan `403 FORBIDDEN`.
  - [x] Kriteria: `PATCH /api/v1/users/me/settings` memperbarui preferensi di DB dan mengembalikan profil terbaru (termasuk field `role`).
- [x] **F3.8 — Buat seeder idempoten untuk 1 Akun Admin di `scripts/seed.ts`** *(Depends on: F3.1, F3.3, F3.7)*
  - [x] Kriteria: `npm run db:seed -w apps/api` membaca `ADMIN_EMAIL`, `ADMIN_PASSWORD`, dan `ADMIN_DISPLAY_NAME` dari `apps/api/.env`, melakukan hash `bcrypt` (`BCRYPT_ROUNDS`), dan melakukan upsert 1 akun dengan `role = 'admin'` ke tabel `users` (tanpa ada kredensial admin yang di-hardcode di kode atau file seed).
  - [x] Kriteria: Login menggunakan akun admin mengembalikan `user.role === "admin"`, sedangkan registrasi publik (`POST /auth/register`) selalu menghasilkan `user.role === "student"`.

**Kriteria Selesai Tahap F3 (Exit Criteria):**
- [x] Alur Register (`student`) → Seed & Login 1 Akun Admin (`admin`) → Me → Refresh → Reuse Detection → Logout terverifikasi penuh di `localhost:3000`.
- [x] Respons & log tidak pernah memuat `password`, `password_hash`, `ADMIN_PASSWORD`, atau token mentah.
- [x] Gerbang Umum (§6.1) lulus.

---

### Tahap F4: Frontend Shell, Design Token & Auth UI
**Mulai jika:** Seluruh Kriteria Selesai Tahap F1 dan F3 tercentang.

- [x] **F4.1 — Pasang Tailwind CSS & inisialisasi `shadcn/ui` dengan token `DESIGN.md`** *(Depends on: F1.3, F3.7)*
  - [x] Kriteria: CSS variables menerapkan warna Washi, Kinari, Sumi, Nezumi, Hai, Shu, Matcha, Kincha, Beni-cha, radius 4px/6px, dan border 1px Hai.
  - [x] Kriteria: Tidak ada warna biru, ungu, neon, atau gradien pada komponen UI.
- [x] **F4.2 — Pasang font self-hosted `@fontsource/noto-sans-jp` & `@fontsource/noto-serif-jp`** *(Depends on: F4.1)*
  - [x] Kriteria: Tab Network browser memuat file `.woff2` dari origin `localhost:5173` sendiri (tanpa request ke Google Fonts).
- [x] **F4.3 — Buat `AppLayout`, komponen `GenkoGrid`, dan halaman 404** *(Depends on: F4.2)*
  - [x] Kriteria: Website desktop (≥ 768px) menampilkan navigation rail kiri; website tampilan mobile (< 768px) menampilkan bottom bar 5 menu (`Kana`, `Tes`, `Tata Bahasa`, `Kanji`, `Saya`); footer memuat link `/atribusi`.
  - [x] Kriteria: Tampilan website responsif rapi pada lebar browser 360px (mobile web) dan 1280px (desktop web) tanpa horizontal scroll.
- [x] **F4.4 — Konfigurasi React Router dengan `React.lazy` untuk seluruh rute (§3.4)** *(Depends on: F4.3)*
  - [x] Kriteria: Semua path rute terdaftar dan di-split menjadi chunk terpisah saat `npm run build -w apps/web`.
- [x] **F4.5 — Buat wrapper `fetch` (`lib/api-client.ts`), `query-keys.ts`, & provider TanStack Query** *(Depends on: F4.4)*
  - [x] Kriteria: Wrapper mengirim `credentials: 'include'` dan header `Authorization: Bearer <token>`.
  - [x] Kriteria: Jika beberapa request mendapat `401` secara bersamaan, hanya **satu** panggilan `POST /api/v1/auth/refresh` yang dikirim (*single-flight*).
- [x] **F4.6 — Buat `auth.store.ts` (Zustand di memori) & bootstrap sesi saat load** *(Depends on: F4.5)*
  - [x] Kriteria: Saat halaman di-reload di `localhost:5173`, sesi login pulih lewat `/auth/refresh`.
  - [x] Kriteria: `localStorage` dan `sessionStorage` terbukti **tidak** menyimpan access token maupun refresh token.
- [x] **F4.7 — Buat halaman `/masuk` dan `/daftar` (`react-hook-form` + Zod + `sonner`)** *(Depends on: F4.6)*
  - [x] Kriteria: Validasi form tampil dalam bahasa Indonesia sebelum request dikirim.
  - [x] Kriteria: Login/register sukses mengarahkan pengguna ke `/dasbor` (atau rute pada query `?next=`).
- [x] **F4.8 — Buat guard `RequireAuth` & tombol Keluar** *(Depends on: F4.7)*
  - [x] Kriteria: Tamu yang mengakses rute terproteksi (mis. `/hafalan`) diarahkan ke `/masuk?next=/hafalan` dan dikembalikan ke `/hafalan` setelah login.
  - [x] Kriteria: Klik Keluar menghapus sesi dan memblokir akses kembali ke rute terproteksi.
- [x] **F4.9 — Buat halaman Beranda (`/`) sesuai desain Stitch** *(Depends on: F4.3, F4.8)*
  - [x] Kriteria: Menampilkan layout editorial asimetris, karakter `あ` besar di `GenkoGrid`, dan daftar 5 tahap belajar bernomor.

**Kriteria Selesai Tahap F4 (Exit Criteria):**
- [x] Alur daftar, masuk, reload sesi, proteksi rute, dan keluar berfungsi end-to-end di `localhost:5173`.
- [x] Seluruh elemen interaktif memiliki fokus ring Shu (`2px`) dan dapat diakses dengan keyboard.
- [x] Gerbang Umum (§6.1) lulus.

---

### Tahap F5: Fitur 1 — Belajar Hiragana & Katakana
**Mulai jika:** Seluruh Kriteria Selesai Tahap F4 tercentang.

- [x] **F5.1 — Buat migrasi `003_kana.sql` (`kana`, `lesson_progress`)** *(Depends on: F4.9)*
  - [x] Kriteria: Tabel `kana` dan `lesson_progress` terbentuk di MySQL `localhost` sesuai `DATABASE_DESIGN.md` §4.3.
- [x] **F5.2 — Susun `apps/api/seed/kana.json` lengkap untuk Hiragana & Katakana** *(Depends on: F5.1)*
  - [x] Kriteria: Mencakup `gojuon` (46 huruf × 2 aksara), `dakuten`, `handakuten`, `yoon`, `sokuon`, dan `long`, lengkap dengan `counterpart_char`, `confusion_note` (`シ/ツ`, `ソ/ン`, `ぬ/め`, `わ/れ/ね`), serta 2–3 contoh kata per huruf.
  - [x] Kriteria: `npm run db:seed -w apps/api` lulus validasi Zod dan mengisi data tanpa duplikat.
- [x] **F5.3 — Implementasikan `GET /kana`, `GET /kana/:script/:char`, dan `POST /progress`** *(Depends on: F5.2)*
  - [x] Kriteria: `GET /api/v1/kana?script=hiragana` mengembalikan daftar kana beserta `completedRows` (jika login); `script=abc` mengembalikan `400`.
  - [x] Kriteria: `GET /api/v1/kana/katakana/%E3%82%B7` mengembalikan detail `シ` beserta `confusionNote` dan `examples`.
- [x] **F5.4 — Buat utilitas Web Speech API (`lib/tts.ts`) & komponen `AudioButton`** *(Depends on: F4.3)*
  - [x] Kriteria: Memutar suara `ja-JP` saat diklik; tombol otomatis disembunyikan jika browser/perangkat tidak memiliki suara `ja-JP`.
- [x] **F5.5 — Buat halaman tabel `/kana/:script` (`features/kana/`)** *(Depends on: F5.3, F5.4)*
  - [x] Kriteria: Memiliki tab Hiragana/Katakana, grid Gojūon 5 kolom (`a-i-u-e-o`) untuk baris `あ–わ + ん`, serta seksi terpisah untuk dakuten, handakuten, yōon, sokuon, dan tanda panjang `ー`.
  - [x] Kriteria: Pengguna login dapat menandai baris selesai ("Tandai baris selesai") dan statusnya bertahan setelah reload.
- [x] **F5.6 — Buat halaman/panel detail `/kana/:script/:char`** *(Depends on: F5.5)*
  - [x] Kriteria: Menampilkan karakter besar (≥ 120px) di dalam `GenkoGrid`, romaji Hepburn, `AudioButton`, tautan ke pasangan aksara lain (`あ ↔ ア`), contoh kata, dan catatan huruf mirip.

**Kriteria Selesai Tahap F5 (Exit Criteria):**
- [x] Seluruh materi Hiragana & Katakana dapat diakses oleh tamu maupun pengguna login di `localhost:5173`.
- [x] Gerbang Umum (§6.1) lulus.

---

### Tahap F6: Fitur 2 — Tes Membaca Kata Gabungan Kana
**Mulai jika:** Seluruh Kriteria Selesai Tahap F5 tercentang.

- [x] **F6.1 — Buat migrasi `004_quiz_kana.sql` (`kana_words`, `quiz_sessions`, `quiz_answers`)** *(Depends on: F5.6)*
  - [x] Kriteria: Tabel terbentuk di MySQL `localhost` sesuai `DATABASE_DESIGN.md` §4.4 dengan collation `utf8mb4_bin` pada kolom `word` dan `user_answer`.
- [x] **F6.2 — Susun `apps/api/seed/kana_words.json` (Level 1–4, kedua aksara)** *(Depends on: F6.1)*
  - [x] Kriteria: Setiap pasangan `(script, level)` untuk Level 1–4 pada Hiragana dan Katakana memiliki **minimal 60 kata** (total ≥ 480 kata) lengkap dengan `romaji` dan `meaning_id`.
- [x] **F6.3 — Implementasikan `lib/romaji-normalize.ts` & unit test `node:test`** *(Depends on: F6.1)*
  - [x] Kriteria: Pasang `wanakana`; menerima varian Hepburn/Kunrei (`shi/si`, `tsu/tu`, `chi/ti`, `fu/hu`, `ji/zi`), `n/nn/m` sebelum `b/p/m` (`shinbun/sinbun/shimbun/shinnbun`), dan vokal panjang (`koohii/kōhī/kouhii`), serta menolak ejaan salah (`kohii`).
  - [x] Kriteria: `npm test -w apps/api` lulus untuk seluruh kasus uji di §3.3.A.
- [x] **F6.4 — Implementasikan endpoint kuis (`POST /quizzes`, `/answers`, `/finish`, `GET /quizzes/:id`, `GET /quizzes`)** *(Depends on: F6.2, F6.3)*
  - [x] Kriteria: Respons `POST /api/v1/quizzes` **tidak** menyertakan `correctAnswer` atau `explanation`.
  - [x] Kriteria: Mode `mixed` mengambil ±50% kata Hiragana dan ±50% kata Katakana; mode `retryFromSessionId` membuat sesi baru hanya dari soal yang salah pada sesi tersebut.
  - [x] Kriteria: Mengakses sesi milik user lain mengembalikan `404 NOT_FOUND`.
- [x] **F6.5 — Buat halaman pengaturan tes `/tes/kana` (`features/kana-test/`)** *(Depends on: F6.4)*
  - [x] Kriteria: Form (`react-hook-form` + Zod) mengizinkan pemilihan Mode (Hiragana / Katakana / Campuran), Level (1–4), Jumlah Soal (10 / 20 / 30), dan Tipe Jawaban (Pilihan Ganda / Ketik / Campuran).
- [x] **F6.6 — Buat halaman sesi tes `/tes/kana/:id` & komponen `HankoStamp`** *(Depends on: F6.5)*
  - [x] Kriteria: Mendukung penuh keyboard (`1–4` untuk memilih opsi, ketik + `Enter` untuk menjawab dan lanjut ke soal berikutnya).
  - [x] Kriteria: Menampilkan umpan balik langsung setelah menjawab (stempel hanko `正` saat benar, jawaban benar + arti kata saat salah).
- [x] **F6.7 — Buat halaman hasil `/tes/kana/:id/hasil`** *(Depends on: F6.6)*
  - [x] Kriteria: Menampilkan skor akhir, durasi pengerjaan, daftar kata yang dijawab salah beserta artinya, dan tombol **"Ulangi yang salah"** yang berfungsi.
- [x] **F6.8 — Buat halaman `/riwayat` dengan TanStack Table (`@tanstack/react-table`)** *(Depends on: F6.4)*
  - [x] Kriteria: Tabel mendukung sorting server-side (`tanggal`, `skor`), filter jenis tes (`kana` / `grammar`), dan paginasi server-side.

**Kriteria Selesai Tahap F6 (Exit Criteria):**
- [x] Tes kana mode Hiragana, Katakana, dan Campuran berjalan penuh dengan keyboard di `localhost:5173` dan riwayatnya tercatat di `/riwayat`.
- [x] Gerbang Umum (§6.1) lulus.

---

### Tahap F7: Fitur 3 — Mesin Tata Bahasa Dasar N5 & Konten Bab 1–5
**Mulai jika:** Seluruh Kriteria Selesai Tahap F6 tercentang.

- [x] **F7.1 — Buat migrasi `005_grammar.sql` (`grammar_lessons`, `grammar_points`)** *(Depends on: F6.8)*
  - [x] Kriteria: Tabel terbentuk di MySQL `localhost` sesuai `DATABASE_DESIGN.md` §4.5.
- [x] **F7.2 — Buat skema Zod `grammarContentBlockSchema` (`packages/shared/src/schemas/grammar.schema.ts`)** *(Depends on: F7.1)*
  - [x] Kriteria: Memvalidasi blok `text`, `pattern`, `example` (dengan token berlabel `S | O | P | particle | other`), `comparison`, dan `conjugation-table` (§3.3.C).
- [x] **F7.3 — Implementasikan `GET /grammar/lessons` & `GET /grammar/lessons/:chapter`** *(Depends on: F7.2)*
  - [x] Kriteria: `GET /api/v1/grammar/lessons` mengembalikan daftar bab beserta `isCompleted` dan mendukung query `?topic=particle|verb|adjective`.
  - [x] Kriteria: `GET /api/v1/grammar/lessons/:chapter` mengembalikan isi lengkap bab; bab di luar `1..25` mengembalikan `404`.
- [x] **F7.4 — Buat parser furigana (`lib/furigana.ts`), `FuriganaText.tsx`, & toggle furigana/romaji** *(Depends on: F7.3)*
  - [x] Kriteria: Format `{漢字|かんじ}` dirender menjadi `<ruby lang="ja">漢字<rt>かんじ</rt></ruby>`.
  - [x] Kriteria: Toggle furigana & romaji berfungsi instan dan tersimpan (di server jika login, di `localStorage` jika tamu).
- [x] **F7.5 — Buat komponen Diagram Kalimat S-O-P vs S-P-O (`SentenceDiagram.tsx`)** *(Depends on: F7.4)*
  - [x] Kriteria: Menampilkan blok kalimat Jepang berlabel teks eksplisit `S` (garis bawah Shu), `O` (Matcha), `P` (Kincha), dan `Partikel` sejajar dengan blok terjemahan bahasa Indonesia (`S-P-O`).
  - [x] Kriteria: Perbedaan peran tidak hanya mengandalkan warna, tetapi selalu memiliki label teks `S`/`O`/`P`.
- [x] **F7.6 — Buat halaman `/tata-bahasa` (3 tab) & `/tata-bahasa/:bab`** *(Depends on: F7.5)*
  - [x] Kriteria: `/tata-bahasa` memiliki tab **Per Bab (1–25)**, **Fokus Partikel**, dan **Verba & Kata Sifat**.
  - [x] Kriteria: `/tata-bahasa/:bab` merender seluruh blok materi, tombol audio per contoh kalimat, tombol "Tandai bab selesai", dan tombol menuju tes bab tersebut.
- [x] **F7.7 — Tulis konten orisinal `seed/grammar_lessons.json` untuk Bab 1–5** *(Depends on: F7.2, F7.6)*
  - [x] Kriteria: Mengikuti cakupan Minna no Nihongo I Bab 1–5 (`です/じゃありません`, `これ/それ/あれ`, `ここ/そこ/あそこ`, waktu & verba `ます/ません/ました/ませんでした`, partikel `は, も, の, へ, に, で, から, まで`).
  - [x] Kriteria: Setiap pola memiliki penjelasan bahasa Indonesia yang ditulis sendiri (0 teks salinan buku) dan ≥ 3 contoh kalimat berdiagram S-O-P.

**Kriteria Selesai Tahap F7 (Exit Criteria):**
- [x] Mesin tata bahasa dan konten Bab 1–5 tampil lengkap di `localhost:5173` dengan diagram S-O-P vs S-P-O yang interaktif.
- [x] Gerbang Umum (§6.1) lulus.

---

### Tahap F8: Fitur 4 — Tes Tata Bahasa (Mesin 4 Tipe Soal & Bank Soal Bab 1–5)
**Mulai jika:** Seluruh Kriteria Selesai Tahap F7 tercentang.

- [x] **F8.1 — Buat migrasi `006_grammar_questions.sql` & skema Zod 4 tipe soal** *(Depends on: F7.7)*
  - [x] Kriteria: Tabel `grammar_questions` terbentuk di MySQL `localhost` sesuai `DATABASE_DESIGN.md` §4.6 dan skema Zod memvalidasi format soal `particle`, `conjugation`, `reorder`, dan `mcq`.
- [x] **F8.2 — Perluas service kuis backend untuk `kind: "grammar"` & unit test** *(Depends on: F8.1)*
  - [x] Kriteria: Mendukung filter soal per bab (`chapters`) maupun per topik (`particle | verb | adjective`).
  - [x] Kriteria: Hasil akhir menghitung `topicBreakdown` dan mengisi `recommendedChapters` untuk bab yang akurasinya < 60%.
  - [x] Kriteria: `npm test -w apps/api` lulus untuk penilaian keempat tipe soal di server.
- [x] **F8.3 — Buat halaman pengaturan `/tes/tata-bahasa` (`features/grammar-test/`)** *(Depends on: F8.2)*
  - [x] Kriteria: Pengguna dapat memilih tes Per Bab (centang satu/beberapa bab) atau Per Topik (Partikel / Verba / Kata Sifat) serta jumlah soal (`10 / 15 / 20`).
- [x] **F8.4 — Buat UI soal `particle` dan `mcq` beserta panel penjelasan** *(Depends on: F8.3)*
  - [x] Kriteria: Dapat dijawab dengan tombol angka `1–4`; setelah menjawab muncul penjelasan lengkap dan link ke `/tata-bahasa/:bab`.
- [x] **F8.5 — Buat UI soal `conjugation` (live `wanakana`) dan `reorder` (susun kalimat S-O-P)** *(Depends on: F8.4)*
  - [x] Kriteria: Pada soal konjugasi, ketikan romaji pengguna otomatis berubah menjadi hiragana secara live (mis. mengetik `"tabemasen"` → `たべません`).
  - [x] Kriteria: Pada soal susun kalimat, pengguna mengklik/mengetuk chip kata untuk menyusun urutan S-O-P dan mengklik ulang untuk mengembalikan (nyaman di browser mobile 360px maupun desktop tanpa library drag-and-drop).
- [x] **F8.6 — Buat halaman hasil `/tes/tata-bahasa/:id/hasil`** *(Depends on: F8.5)*
  - [x] Kriteria: Menampilkan skor total, akurasi per topik, daftar rekomendasi bab yang perlu diulang (< 60%), daftar jawaban salah + penjelasan, serta tombol "Ulangi yang salah".
- [x] **F8.7 — Tulis `seed/grammar_questions.json` untuk Bab 1–5 (≥ 15 soal/bab)** *(Depends on: F8.2)*
  - [x] Kriteria: Setiap bab dari Bab 1 s.d. Bab 5 memiliki minimal 15 soal (total ≥ 75 soal) yang mencakup keempat tipe soal dan lolos validasi Zod.

**Kriteria Selesai Tahap F8 (Exit Criteria):**
- [x] Keempat tipe soal tata bahasa berfungsi di website (tampilan desktop & tampilan mobile browser) pada `localhost:5173` dan terintegrasi dengan halaman `/riwayat`.
- [x] Gerbang Umum (§6.1) lulus.

---

### Tahap F9: Ekspansi Konten Tata Bahasa & Bank Soal Bab 6–25
**Mulai jika:** Seluruh Kriteria Selesai Tahap F8 tercentang.

- [x] **F9.1 — Tulis konten pelajaran & ≥ 15 soal/bab untuk Bab 6–9** *(Depends on: F8.7)*
  - [x] Kriteria: Mencakup partikel objek `を`, tempat/alat `で`, pemberian `あげます/もらいます`, kata sifat `i-keiyōshi` & `na-keiyōshi` positif/negatif, dan partikel `が` (`すき/じょうず/わかります`).
  - [x] Kriteria: Lolos validasi Zod dan menambah ≥ 60 soal di DB lokal.
- [x] **F9.2 — Tulis konten pelajaran & ≥ 15 soal/bab untuk Bab 10–13** *(Depends on: F9.1)*
  - [x] Kriteria: Mencakup keberadaan `あります/います`, kata bantu bilangan, bentuk lampau kata sifat & nominal, perbandingan, serta keinginan `ほしい / ～たい`.
  - [x] Kriteria: Lolos validasi Zod dan menambah ≥ 60 soal di DB lokal.
- [x] **F9.3 — Tulis konten pelajaran & ≥ 15 soal/bab untuk Bab 14–17** *(Depends on: F9.2)*
  - [x] Kriteria: Mencakup penggolongan Verba Grup I/II/III, **bentuk te (`～て`)**, `～てください`, `～ています`, izin `～てもいいです`, larangan `～てはいけません`, penyambungan kalimat, dan bentuk negatif biasa `～ない`.
  - [x] Kriteria: Lolos validasi Zod dan menambah ≥ 60 soal di DB lokal.
- [x] **F9.4 — Tulis konten pelajaran & ≥ 15 soal/bab untuk Bab 18–21** *(Depends on: F9.3)*
  - [x] Kriteria: Mencakup **bentuk kamus (`じしょけい`)**, `ことができます`, **bentuk lampau biasa / bentuk ta (`～た`)**, `～たことがあります`, `～たり～たり`, bentuk sopan vs bentuk biasa (`ふつうけい`), serta `～とおもいます / ～といいます`.
  - [x] Kriteria: Lolos validasi Zod dan menambah ≥ 60 soal di DB lokal.
- [x] **F9.5 — Tulis konten pelajaran & ≥ 15 soal/bab untuk Bab 22–25** *(Depends on: F9.4)*
  - [x] Kriteria: Mencakup modifikasi kata benda dengan klausa, `～とき`, `くれます/てあげます/てもらいます`, dan pengandaian `～たら / ～ても`.
  - [x] Kriteria: Total seluruh 25 bab dan ≥ 375 soal tersedia di DB lokal.
- [x] **F9.6 — Lengkapi modul perbandingan 6 partikel dasar (`は, が, を, に, で, へ`)** *(Depends on: F9.5)*
  - [x] Kriteria: Tab **Fokus Partikel** di `/tata-bahasa` menampilkan fungsi lengkap ke-6 partikel beserta tabel perbandingan `は vs が`, `に vs で`, dan `に vs へ`.

**Kriteria Selesai Tahap F9 (Exit Criteria):**
- [x] Seluruh 25 bab tata bahasa N5 dan ≥ 375 soal lengkap, orisinal, dan mencakup seluruh fokus PRD §5.3.
- [x] Gerbang Umum (§6.1) lulus.

---

### Tahap F10: Fitur 5 — Kosakata, Kanji Dasar, KanjiVG & Hafalan SRS
**Mulai jika:** Seluruh Kriteria Selesai Tahap F9 tercentang.

- [x] **F10.1 — Buat migrasi `007_vocab_kanji_srs.sql` (`vocabulary`, `kanji`, `kanji_examples`, `srs_cards`)** *(Depends on: F9.6)*
  - [x] Kriteria: Keempat tabel terbentuk di MySQL `localhost` sesuai `DATABASE_DESIGN.md` §4.7.
- [x] **F10.2 — Susun `seed/vocabulary.json` (Bab 1–25) & endpoint `GET /api/v1/vocabulary`** *(Depends on: F10.1)*
  - [x] Kriteria: Setiap bab 1–25 memiliki minimal 25 kosakata inti dengan `kana`, `kanji` (bila ada), `romaji`, `meaning_id`, dan `part_of_speech`.
- [x] **F10.3 — Susun `seed/kanji.json` (±100 kanji N5 + contoh kata onyomi/kunyomi)** *(Depends on: F10.1)*
  - [x] Kriteria: ±100 kanji N5 terbagi ke 7 kelompok bertahap (`angka`, `waktu`, `orang_tubuh`, `alam`, `arah_tempat`, `verba_dasar`, `sifat_dasar`), lengkap dengan `onyomi_json` (katakana), `kunyomi_json` (hiragana dengan titik pemisah okurigana, mis. `た.べる`), `stroke_count`, dan ≥ 3 contoh kata per kanji.
- [x] **F10.4 — Siapkan aset SVG KanjiVG di `apps/web/public/kanjivg/` & endpoint `GET /kanji`** *(Depends on: F10.3)*
  - [x] Kriteria: Setiap `kanjivg_file` pada tabel `kanji` terbukti memiliki file `.svg` yang valid di `apps/web/public/kanjivg/`.
  - [x] Kriteria: `GET /api/v1/kanji` dan `GET /api/v1/kanji/:char` mengembalikan data sesuai `API_DOCUMENTATION.md` §7.2–7.3.
- [x] **F10.5 — Buat komponen animasi urutan goresan `KanjiStrokeViewer.tsx`** *(Depends on: F10.4)*
  - [x] Kriteria: Menganimasikan setiap `<path>` goresan KanjiVG secara berurutan menggunakan `stroke-dasharray` & `stroke-dashoffset` di atas grid `GenkoGrid`.
  - [x] Kriteria: Memiliki kontrol **Putar**, **Jeda**, **Maju per Goresan**, **Ulang**, menampilkan nomor urutan goresan, dan menghormati `prefers-reduced-motion`.
- [x] **F10.6 — Buat halaman `/kosakata`, `/kosakata/:bab`, `/kanji`, `/kanji/:char`, dan `/kanji/onyomi-kunyomi`** *(Depends on: F10.2, F10.5)*
  - [x] Kriteria: Halaman `/kanji/onyomi-kunyomi` menjelaskan perbedaan Onyomi (bacaan asal Tionghoa, umumnya kata majemuk *jukugo*) vs Kunyomi (bacaan asli Jepang, umumnya kanji tunggal / diikuti okurigana) dan ditautkan dari setiap halaman detail kanji.
- [x] **F10.7 — Implementasikan algoritma SM-2 (`lib/sm2.ts`) & unit test `node:test`** *(Depends on: F10.1)*
  - [x] Kriteria: `npm test -w apps/api` lulus untuk seluruh skenario nilai `again` (`q=0`), `hard` (`q=3`), `good` (`q=4`), dan `easy` (`q=5`) sesuai rumus §3.3.B.
- [x] **F10.8 — Implementasikan endpoint SRS (`POST /srs/decks`, `GET /srs/due`, `POST /srs/reviews`)** *(Depends on: F10.7)*
  - [x] Kriteria: `POST /api/v1/srs/decks` menambahkan kartu kosakata per bab atau kanji per kelompok secara idempoten (`INSERT IGNORE`).
  - [x] Kriteria: `GET /api/v1/srs/due` membatasi jumlah kartu baru per hari sesuai `user.daily_new_cards` berdasarkan jumlah kartu dengan `first_reviewed_at` hari ini (WIB).
- [x] **F10.9 — Buat halaman review kartu flash `/hafalan` (`features/srs/`)** *(Depends on: F10.8)*
  - [x] Kriteria: Kartu flash dapat dibalik dengan tombol `Spasi` dan dinilai dengan tombol angka `1` (Lupa), `2` (Sulit), `3` (Ingat), `4` (Mudah).
  - [x] Kriteria: Pengguna dapat mengubah batas kartu baru harian (`5..30`) dan melihat ringkasan setelah antrean hari ini selesai.
- [x] **F10.10 — Buat halaman `/atribusi` (KanjiVG & KANJIDIC2)** *(Depends on: F10.4)*
  - [x] Kriteria: Mencantumkan atribusi & lisensi **KanjiVG (CC BY-SA 3.0)** dan **KANJIDIC2 / EDRDG (CC BY-SA 4.0)** serta dapat diakses dari footer.

**Kriteria Selesai Tahap F10 (Exit Criteria):**
- [x] Kosakata, kanji, animasi urutan goresan, halaman konsep Onyomi/Kunyomi, dan siklus hafalan SRS harian berjalan di `localhost:5173`.
- [x] Gerbang Umum (§6.1) lulus.

---

### Tahap F11: Dashboard Progres & Rekomendasi Belajar
**Mulai jika:** Seluruh Kriteria Selesai Tahap F10 tercentang.

- [x] **F11.1 — Implementasikan `GET /api/v1/progress/summary`** *(Depends on: F10.9)*
  - [x] Kriteria: Mengembalikan jumlah baris Hiragana/Katakana selesai, bab tata bahasa selesai, jumlah kartu SRS jatuh tempo hari ini, 5 riwayat tes terakhir, dan rekomendasi `nextAction` sesuai urutan prioritas di `API_DOCUMENTATION.md` §8.2.
- [x] **F11.2 — Buat halaman `/dasbor` (`features/dashboard/`) sesuai desain Stitch** *(Depends on: F11.1)*
  - [x] Kriteria: Menampilkan kartu rekomendasi langkah berikutnya, indikator progres tiap fitur, kartu jatuh tempo SRS, dan pintasan ke riwayat tes.
  - [x] Kriteria: Tampil benar baik untuk pengguna baru (progres 0%) maupun pengguna aktif.

**Kriteria Selesai Tahap F11 (Exit Criteria):**
- [x] Dashboard menampilkan progres akurat secara real-time di `localhost:5173`.
- [x] Gerbang Umum (§6.1) lulus.

---

### Tahap F12: Hardening Lokal, Audit Aksesibilitas & Dokumentasi README
**Mulai jika:** Seluruh Kriteria Selesai Tahap F11 tercentang.

- [x] **F12.1 — Audit performa & ukuran bundle frontend (`npm run build -w apps/web`)** *(Depends on: F11.2)*
  - [x] Kriteria: Skor Lighthouse Web (Mobile & Desktop) Performance ≥ 85 dan LCP < 2,5 detik pada halaman `/`, `/kana/hiragana`, dan `/tata-bahasa/1`.
- [x] **F12.2 — Audit aksesibilitas (WCAG 2.1 AA)** *(Depends on: F11.2)*
  - [x] Kriteria: Skor Lighthouse Accessibility ≥ 95; semua teks Jepang memiliki `lang="ja"`; semua halaman tes & SRS dapat dioperasikan penuh dengan keyboard.
- [x] **F12.3 — Audit keamanan dependency & Content-Security-Policy (CSP)** *(Depends on: F11.2)*
  - [x] Kriteria: `npm audit --omit=dev` melaporkan 0 kerentanan *high* atau *critical*.
  - [x] Kriteria: Tidak ada error pelanggaran CSP di console browser.
- [x] **F12.4 — Tulis dokumentasi `README.md` di root** *(Depends on: F12.1–F12.3)*
  - [x] Kriteria: Memuat panduan setup MySQL `localhost` (hanya menggunakan contoh nilai dummy), perintah migrasi & seed, perintah unit test, serta panduan deploy ke Railway + Vercel.

**Kriteria Selesai Tahap F12 (Exit Criteria):**
- [x] Seluruh fitur selesai, teruji penuh di `localhost`, dan lulus audit Lighthouse serta `npm audit`.
- [x] Gerbang Umum (§6.1) lulus.

---

### Tahap F13: Deployment Production ke Railway (MySQL) & Vercel (Tahap Terakhir)
**Mulai jika:** Seluruh Kriteria Selesai Tahap F12 tercentang.

- [ ] **F13.1 — Provision database MySQL 8 Production di Railway (region Singapore)** *(Depends on: F12.4)*
  - [ ] Kriteria: Instance MySQL 8 aktif di Railway region Singapore dan `MYSQL_PUBLIC_URL` dapat diakses dari luar jaringan Railway.
- [ ] **F13.2 — Buat adapter Serverless Function `api/index.ts` & `vercel.json` di root** *(Depends on: F12.4)*
  - [ ] Kriteria: `api/index.ts` mengekspor `default app` dari `apps/api/src/app.ts` dan `vercel.json` mengatur region `sin1`, rewrite `/api/(.*)` → `/api`, serta SPA fallback `/((?!api/).*)` → `/index.html` (§3.2).
  - [ ] Kriteria: `npm run build -w apps/web` menghasilkan output statis di `apps/web/dist`.
- [ ] **F13.3 — Konfigurasi project & Environment Variables di Vercel Production** *(Depends on: F13.1, F13.2)*
  - [ ] Kriteria: Seluruh environment variables backend (`DATABASE_URL` dari `MYSQL_PUBLIC_URL` Railway, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, dll.) diset di dashboard Vercel dengan scope **Production** saja.
  - [ ] Kriteria: Tidak ada secret asli di `vercel.json`, kode sumber, maupun repository git.
- [ ] **F13.4 — Jalankan migrasi & seed ke database MySQL Railway Production** *(Depends on: F13.1, F13.3)*
  - [ ] Kriteria: `npm run db:migrate -w apps/api` dan `npm run db:seed -w apps/api` berhasil dijalankan dari terminal lokal ke DB Railway (dengan `DATABASE_URL` diset sementara di sesi terminal, bukan disimpan di file yang di-commit).
- [ ] **F13.5 — Verifikasi end-to-end di domain Vercel Production & audit akhir Checklist Kredensial** *(Depends on: F13.3, F13.4)*
  - [ ] Kriteria: `GET https://<domain>/api/v1/health` mengembalikan `{ "data": { "ok": true, "db": true } }`.
  - [ ] Kriteria: Refresh langsung di sub-rute SPA (mis. `https://<domain>/kana/hiragana`), alur Register/Login/Refresh Cookie, Tes Kana, Tes Tata Bahasa, Animasi KanjiVG, dan SRS berjalan normal di production.
  - [ ] Kriteria: Pemeriksaan `git log -p` bersih 100% dari password, JWT secret, maupun URL koneksi database asli.

**Kriteria Selesai Tahap F13 / Rilis MVP (Exit Criteria):**
- [ ] Seluruh checkbox pada Tahap F0 s.d. F13 tercentang (`[x]`).
- [ ] Aplikasi **Samido** live di Vercel + Railway dan seluruh kriteria penerimaan di `PRD.md` §5 terpenuhi.

---

## 6. Gerbang Kualitas Umum & Checklist Kredensial

### 6.1 Gerbang Umum (Wajib dijalankan di akhir SETIAP tahap F0–F13)
- [ ] `npm run typecheck` lulus di seluruh workspace (`packages/shared`, `apps/api`, `apps/web`).
- [ ] `npm run lint` lulus dengan 0 error.
- [ ] `npm test -w apps/api` lulus untuk seluruh unit test `node:test` (mulai F2).
- [ ] `GET /api/v1/health` mengembalikan `{ "data": { "ok": true, "db": true } }` (terhadap MySQL `localhost` pada tahap F2–F12, dan terhadap domain Vercel + Railway pada tahap F13).
- [ ] Tidak ada package/library baru di `package.json` selain yang diizinkan di [PRD.md §6](./PRD.md).
- [ ] **Checklist Kredensial** di bawah lulus 100%.

### 6.2 Checklist Kredensial (Wajib sebelum setiap commit & push)
- [ ] `git status` tidak menampilkan `.env`, `.env.local`, `.vercel/`, `.railway/`, `*.pem`, `*.key`, dump `.sql`, atau file log.
- [ ] `git check-ignore apps/api/.env apps/web/.env` mengembalikan kedua path.
- [ ] `git grep -nE "mysql://[^:]+:[^@]+@"` hanya menemukan contoh dummy `change_me` di `.env.example` atau `docs/`.
- [ ] Tidak ada secret di `vercel.json`, kode sumber, `README.md`, atau variabel berawalan `VITE_*`.
- [ ] Build output `apps/web/dist` tidak mengandung string `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, atau `DATABASE_URL`.
- [ ] Jika suatu kredensial tidak sengaja terlihat atau ter-commit: **segera rotasi/ganti secret tersebut di dashboard Railway/Vercel terlebih dahulu**, baru bersihkan riwayat git.
