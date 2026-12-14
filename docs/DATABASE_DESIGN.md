# Desain Database & Penyimpanan Lokal: Samido

> **Status Arsitektur Aktif (Keputusan [PRD.md D23](./PRD.md) — 6 Desember 2026):**
> Proyek Samido telah beralih ke **100% Static Frontend-Only SPA tanpa login dan tanpa backend MySQL**.
> - **Data Materi Statis (Read-Only):** Disimpan sebagai 7 file JSON di `apps/web/public/data/` (`kana.json`, `kana_words.json`, `grammar_lessons.json`, `grammar_questions.json`, `vocabulary.json`, `kanji.json`, `thematic_lessons.json`) + 106 file SVG KanjiVG di `apps/web/public/kanjivg/`, divalidasi oleh skema Zod `@samido/shared` melalui unit test `content-integrity.test.ts`.
> - **Data Pengguna (Read-Write di Browser via Zustand `persist` → `localStorage`):**
>   | Key `localStorage` | Store (`apps/web/src/stores/`) | Versi | Isi State |
>   |---|---|---|---|
>   | `samido_progress_v1` | `progress.store.ts` | `1` | `completedKanaRows` (`hiragana:<baris>`, `katakana:<baris>`), `completedGrammarChapters` (`1..25`), `completedThematicSlugs` (slug modul tematik selesai) |
>   | `samido_srs_v1` | `srs.store.ts` | `1` | `nextCardId`, `cards` (`Record<string, LocalSrsCard>` dengan kunci stabil `vocab:<id>` / `kanji:<char>` / `thematic:<slug>:<id>`, `easeFactor`, `intervalDays`, `repetitions`, `dueAt`, `firstReviewedAt`, `lastReviewedAt`) |
>   | `samido_quiz_history_v1` | `quiz-history.store.ts` | `1` | `nextSessionId`, `sessions` (maks. 200 sesi terakhir untuk `kind`: `kana | grammar | vocabulary` beserta soal, jawaban, durasi, dan skor) |
>   | `samido_ui_preferences` | `preference.store.ts` | `1` | `showFurigana`, `showRomaji`, `dailyNewCards` (di-clamp `5..30`), `theme` (`light | dark`) |
>
> *Spesifikasi MySQL 8 di bawah ini dipertahankan sebagai arsip historis desain relasional awal (F0–F12).*

---

| Item | Nilai |
|---|---|
| RDBMS | MySQL 8.x (`localhost:3306` untuk pengembangan lokal `F2`–`F12`; Railway MySQL pada tahap deployment akhir `F13`) |
| Driver | `mysql2/promise` (tanpa ORM, wajib *prepared statements* `pool.execute(sql, params)`) |
| Charset & Collation Default | `CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci` |
| Collation Kolom Kana/Kanji | `utf8mb4_bin` (agar perbandingan karakter peka aksara: `あ` ≠ `ア`, `っ` ≠ `つ`) |
| Dokumen Terkait | [PRD.md](./PRD.md) · [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) · [DEVELOPMENT_PLAN.md](./DEVELOPMENT_PLAN.md) |

---

## 1. Catatan Penting & Resolusi Ambiguitas Skema

Sebelum mengimplementasikan migrasi SQL, perhatikan 4 aturan berikut agar tidak terjadi kesalahan implementasi:

1. **Penamaan `meaning_id`**: Akhiran `_id` pada kolom `meaning_id` berarti **Bahasa Indonesia** (tipe data `VARCHAR` / `TEXT`), **bukan** *Foreign Key* integer.
2. **Perhitungan Kuota Kartu Baru SRS (`first_reviewed_at`)**: Tabel `srs_cards` memiliki kolom `first_reviewed_at DATETIME NULL`. Saat kartu baru (`repetitions = 0` dan `first_reviewed_at IS NULL`) direview pertama kali, `first_reviewed_at` diisi waktu saat itu. Kuota kartu baru harian dihitung dari jumlah kartu user dengan `DATE(CONVERT_TZ(first_reviewed_at, '+00:00', '+07:00')) = CURDATE()` (zona waktu WIB).
3. **Detail Kana & Huruf Mirip**: Tabel `kana` menyimpan `col_key`, `examples_json`, dan `confusion_note` agar endpoint detail huruf (`GET /api/v1/kana/:script/:char`) tidak perlu menebak data pasangan huruf mirip (seperti シ vs ツ, ソ vs ン, ぬ vs め).
4. **Pengembangan di `localhost` & Kesiapan Serverless (Tahap Akhir `F13`)**:
   - Selama tahap `F2` s.d. `F12`, gunakan database MySQL 8 lokal (`mysql://user:password@localhost:3306/samido`) di `apps/api/.env`.
   - Buat pool koneksi sebagai **singleton** di level modul dengan `connectionLimit: Number(process.env.DB_POOL_LIMIT ?? 3)`, `waitForConnections: true`, `enableKeepAlive: true` sehingga saat di-deploy ke Vercel + Railway pada tahap terakhir (`F13`), kode tidak perlu diubah.
   - **Jangan** menjalankan migrasi otomatis saat aplikasi menyala. Migrasi selalu dijalankan lewat CLI (`npm run db:migrate -w apps/api`).

---

## 2. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
  users ||--o{ refresh_tokens : "memiliki sesi"
  users ||--o{ quiz_sessions : "mengerjakan tes"
  quiz_sessions ||--o{ quiz_answers : "berisi jawaban"
  users ||--o{ srs_cards : "menghafal kartu"
  users ||--o{ lesson_progress : "menyelesaikan materi"

  grammar_lessons ||--o{ grammar_points : "memiliki poin pola"
  grammar_lessons ||--o{ grammar_questions : "memiliki bank soal"
  grammar_points o|--o{ grammar_questions : "dirujuk penjelasan soal"
  grammar_lessons ||--o{ vocabulary : "memperkenalkan kosakata"

  kanji ||--o{ kanji_examples : "memiliki contoh kata"
```

> Catatan: `srs_cards` menggunakan relasi polimorfik ringan (`item_type` = `'vocab'` atau `'kanji'`, `item_id` merujuk ke `vocabulary.id` atau `kanji.id`) agar satu tabel jadwal SRS melayani kosakata maupun kanji.

---

## 3. Urutan File Migrasi SQL

Seluruh file migrasi disimpan di `apps/api/migrations/` dan dieksekusi berurutan oleh `apps/api/scripts/migrate.ts`. **Dilarang mengubah file migrasi yang sudah pernah dijalankan.**

| File Migrasi | Tabel yang Dibuat | Tahap di Development Plan |
|---|---|---|
| `001_init.sql` | `schema_migrations` | F2 (Database Lokal & Backend Inti) |
| `002_auth.sql` | `users`, `refresh_tokens`, `rate_limits` | F3 (Autentikasi Backend) |
| `003_kana.sql` | `kana`, `lesson_progress` | F5 (Fitur 1: Belajar Kana) |
| `004_quiz_kana.sql` | `kana_words`, `quiz_sessions`, `quiz_answers` | F6 (Fitur 2: Tes Kana) |
| `005_grammar.sql` | `grammar_lessons`, `grammar_points` | F7 (Fitur 3: Tata Bahasa) |
| `006_grammar_questions.sql` | `grammar_questions` | F8 (Fitur 4: Tes Tata Bahasa) |
| `007_vocab_kanji_srs.sql` | `vocabulary`, `kanji`, `kanji_examples`, `srs_cards` | F10 (Fitur 5: Kosakata, Kanji & SRS) |

---

## 4. Spesifikasi Lengkap Tabel (DDL)

### 4.1 `001_init.sql` — Pencatat Migrasi

```sql
CREATE TABLE IF NOT EXISTS schema_migrations (
  version VARCHAR(64) NOT NULL,
  applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (version)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

### 4.2 `002_auth.sql` — Pengguna, Sesi Token, dan Rate Limiter

```sql
CREATE TABLE users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  username VARCHAR(30) NOT NULL COMMENT 'Format ^[a-z0-9_]{3,30}$ (diubah dari email pada migrasi 008_username_auth.sql)',
  password_hash VARCHAR(255) NOT NULL,
  display_name VARCHAR(100) NOT NULL,
  role ENUM('student', 'admin') NOT NULL DEFAULT 'student',
  daily_new_cards TINYINT UNSIGNED NOT NULL DEFAULT 10,
  show_furigana TINYINT(1) NOT NULL DEFAULT 1,
  show_romaji TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE refresh_tokens (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  token_hash CHAR(64) NOT NULL COMMENT 'SHA-256 hex dari JWT refresh token',
  family_id CHAR(36) NOT NULL COMMENT 'UUID keluarga rotasi token',
  expires_at DATETIME NOT NULL,
  revoked_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_refresh_tokens_hash (token_hash),
  KEY idx_refresh_tokens_user (user_id),
  KEY idx_refresh_tokens_family (family_id),
  CONSTRAINT fk_refresh_tokens_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE rate_limits (
  `key` VARCHAR(255) NOT NULL COMMENT 'Format: login:<ip>:<username>',
  hits INT UNSIGNED NOT NULL DEFAULT 1,
  reset_at DATETIME NOT NULL,
  PRIMARY KEY (`key`),
  KEY idx_rate_limits_reset (reset_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

### 4.3 `003_kana.sql` — Huruf Kana & Progres Belajar

```sql
CREATE TABLE kana (
  id SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
  script ENUM('hiragana', 'katakana') NOT NULL,
  `char` VARCHAR(8) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  romaji VARCHAR(16) NOT NULL,
  row_key VARCHAR(16) NOT NULL COMMENT 'a, ka, sa, ta, na, ha, ma, ya, ra, wa, n, ga, za, da, ba, pa, kya, dst.',
  col_key VARCHAR(8) NOT NULL COMMENT 'a, i, u, e, o, ya, yu, yo, n, special',
  category ENUM('gojuon', 'dakuten', 'handakuten', 'yoon', 'sokuon', 'long') NOT NULL,
  counterpart_char VARCHAR(8) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NULL COMMENT 'Padanan di aksara lain, mis. あ -> ア',
  confusion_note VARCHAR(500) NULL COMMENT 'Catatan pembeda huruf mirip, mis. シ vs ツ',
  examples_json JSON NOT NULL COMMENT 'Array [{word, romaji, meaning_id}]',
  sort_order SMALLINT UNSIGNED NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_kana_script_char (script, `char`),
  KEY idx_kana_script_cat_order (script, category, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE lesson_progress (
  user_id INT UNSIGNED NOT NULL,
  area ENUM('kana_row', 'grammar_chapter') NOT NULL,
  ref_key VARCHAR(32) NOT NULL COMMENT 'Mis. hiragana:ka atau chapter:3',
  completed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, area, ref_key),
  CONSTRAINT fk_lesson_progress_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

**Contoh isi `examples_json` pada tabel `kana`:**
```json
[
  { "word": "さくら", "romaji": "sakura", "meaning_id": "bunga sakura" },
  { "word": "かさ", "romaji": "kasa", "meaning_id": "payung" }
]
```

### 4.4 `004_quiz_kana.sql` — Bank Kata Kana & Sesi Tes

```sql
CREATE TABLE kana_words (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  script ENUM('hiragana', 'katakana') NOT NULL,
  word VARCHAR(32) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  romaji VARCHAR(64) NOT NULL,
  meaning_id VARCHAR(255) NOT NULL COMMENT 'Arti dalam bahasa Indonesia (bukan FK)',
  level TINYINT UNSIGNED NOT NULL COMMENT '1=gojuon, 2=+dakuten/handakuten, 3=+yoon/sokuon, 4=+vokal panjang/4+ huruf',
  PRIMARY KEY (id),
  UNIQUE KEY uq_kana_words_script_word (script, word),
  KEY idx_kana_words_script_level (script, level)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE quiz_sessions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  kind ENUM('kana', 'grammar') NOT NULL,
  config_json JSON NOT NULL COMMENT 'Pengaturan sesi yang dipilih user',
  questions_json JSON NOT NULL COMMENT 'Array soal lengkap BESERTA kunci jawaban (HANYA dibaca di server)',
  total SMALLINT UNSIGNED NOT NULL,
  correct SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  finished_at DATETIME NULL,
  duration_seconds INT UNSIGNED NULL,
  PRIMARY KEY (id),
  KEY idx_quiz_sessions_user_kind_started (user_id, kind, started_at DESC),
  CONSTRAINT fk_quiz_sessions_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE quiz_answers (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  session_id BIGINT UNSIGNED NOT NULL,
  question_index SMALLINT UNSIGNED NOT NULL COMMENT 'Indeks 0..total-1 pada questions_json',
  user_answer VARCHAR(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  is_correct TINYINT(1) NOT NULL,
  answered_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_quiz_answers_session_idx (session_id, question_index),
  CONSTRAINT fk_quiz_answers_session
    FOREIGN KEY (session_id) REFERENCES quiz_sessions (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

**Struktur `questions_json` di `quiz_sessions` (disimpan di server):**
```json
[
  {
    "index": 0,
    "sourceId": 42,
    "questionType": "mcq",
    "topic": "kana",
    "prompt": "さくら",
    "options": ["sakura", "zakura", "takura", "makura"],
    "correctAnswer": "sakura",
    "explanation": "さ (sa) + く (ku) + ら (ra) = sakura (bunga sakura)",
    "lessonChapter": null
  }
]
```
> Saat dikirim ke browser pada `POST /api/v1/quizzes`, field `correctAnswer` dan `explanation` **wajib dihapus** dari setiap elemen.

### 4.5 `005_grammar.sql` — Bab & Poin Tata Bahasa N5

```sql
CREATE TABLE grammar_lessons (
  id SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
  chapter TINYINT UNSIGNED NOT NULL COMMENT 'Bab 1 sampai 25',
  slug VARCHAR(64) NOT NULL,
  title VARCHAR(150) NOT NULL,
  summary VARCHAR(500) NOT NULL,
  sort_order TINYINT UNSIGNED NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_grammar_lessons_chapter (chapter),
  UNIQUE KEY uq_grammar_lessons_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE grammar_points (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  lesson_id SMALLINT UNSIGNED NOT NULL,
  topic ENUM('particle', 'verb', 'adjective', 'other') NOT NULL,
  title VARCHAR(150) NOT NULL,
  pattern VARCHAR(150) NOT NULL COMMENT 'Rumus pola, mis. N1 は N2 です',
  content_json JSON NOT NULL COMMENT 'Array blok materi: text, pattern, example (S-O-P), conjugation-table, comparison',
  sort_order TINYINT UNSIGNED NOT NULL,
  PRIMARY KEY (id),
  KEY idx_grammar_points_lesson_order (lesson_id, sort_order),
  KEY idx_grammar_points_topic (topic),
  CONSTRAINT fk_grammar_points_lesson
    FOREIGN KEY (lesson_id) REFERENCES grammar_lessons (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

### 4.6 `006_grammar_questions.sql` — Bank Soal Tata Bahasa

```sql
CREATE TABLE grammar_questions (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  lesson_id SMALLINT UNSIGNED NOT NULL,
  point_id INT UNSIGNED NULL,
  topic ENUM('particle', 'verb', 'adjective', 'other') NOT NULL,
  type ENUM('particle', 'conjugation', 'reorder', 'mcq') NOT NULL,
  prompt_json JSON NOT NULL,
  options_json JSON NULL COMMENT 'Untuk particle, mcq, dan potongan kata reorder',
  answer_json JSON NOT NULL COMMENT 'Kunci jawaban (string atau array varian yang diterima)',
  explanation VARCHAR(1000) NOT NULL,
  PRIMARY KEY (id),
  KEY idx_grammar_questions_lesson (lesson_id),
  KEY idx_grammar_questions_topic (topic),
  CONSTRAINT fk_grammar_questions_lesson
    FOREIGN KEY (lesson_id) REFERENCES grammar_lessons (id) ON DELETE CASCADE,
  CONSTRAINT fk_grammar_questions_point
    FOREIGN KEY (point_id) REFERENCES grammar_points (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

**Format JSON per tipe soal di `grammar_questions`:**

| `type` | `prompt_json` | `options_json` | `answer_json` |
|---|---|---|---|
| `particle` | `{ "sentence": "{私\|わたし} ＿ {学生\|がくせい}です。", "translation_id": "Saya adalah mahasiswa." }` | `["は", "を", "に", "で"]` | `["は"]` |
| `conjugation` | `{ "baseWord": "{食\|た}べる", "wordGroup": "Grup II", "targetForm": "Bentuk te", "hint_id": "makan" }` | `null` | `["たべて", "食べて"]` |
| `reorder` | `{ "instruction_id": "Susun menjadi kalimat S-O-P yang benar:", "translation_id": "Saya makan roti." }` | `["{私\|わたし}は", "パンを", "{食\|た}べます"]` | `["{私\|わたし}は パンを {食\|た}べます"]` |
| `mcq` | `{ "question": "Kalimat mana yang menyatakan pergi ke Kyoto?" }` | `["きょうとへ いきます", "きょうとを いきます", "きょうとで いきます", "きょうとが いきます"]` | `["きょうとへ いきます"]` |

### 4.7 `007_vocab_kanji_srs.sql` — Kosakata, Kanji, dan Kartu SRS

```sql
CREATE TABLE vocabulary (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  lesson_id SMALLINT UNSIGNED NOT NULL,
  kana VARCHAR(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  kanji VARCHAR(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NULL,
  romaji VARCHAR(100) NOT NULL,
  meaning_id VARCHAR(255) NOT NULL COMMENT 'Arti bahasa Indonesia (bukan FK)',
  part_of_speech ENUM('noun', 'verb_1', 'verb_2', 'verb_3', 'i_adj', 'na_adj', 'adverb', 'expression', 'particle') NOT NULL,
  sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uq_vocab_lesson_kana_kanji (lesson_id, kana, kanji),
  KEY idx_vocab_lesson_order (lesson_id, sort_order),
  CONSTRAINT fk_vocabulary_lesson
    FOREIGN KEY (lesson_id) REFERENCES grammar_lessons (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE kanji (
  id SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `character` CHAR(1) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  meaning_id VARCHAR(255) NOT NULL COMMENT 'Arti bahasa Indonesia',
  onyomi_json JSON NOT NULL COMMENT 'Array string katakana, mis. ["ニチ", "ジツ"]',
  kunyomi_json JSON NOT NULL COMMENT 'Array string hiragana dengan titik okurigana, mis. ["ひ", "-び", "-か"]',
  stroke_count TINYINT UNSIGNED NOT NULL,
  jlpt TINYINT UNSIGNED NOT NULL DEFAULT 5,
  group_key VARCHAR(32) NOT NULL COMMENT 'angka, waktu, orang_tubuh, alam, arah_tempat, verba_dasar, sifat_dasar',
  kanjivg_file VARCHAR(32) NOT NULL COMMENT 'Nama file di /kanjivg/, mis. 065e5.svg',
  sort_order SMALLINT UNSIGNED NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_kanji_character (`character`),
  KEY idx_kanji_group_order (group_key, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE kanji_examples (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  kanji_id SMALLINT UNSIGNED NOT NULL,
  word VARCHAR(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  reading VARCHAR(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  romaji VARCHAR(100) NOT NULL,
  meaning_id VARCHAR(255) NOT NULL,
  reading_type ENUM('on', 'kun', 'special') NOT NULL,
  PRIMARY KEY (id),
  KEY idx_kanji_examples_kanji (kanji_id),
  CONSTRAINT fk_kanji_examples_kanji
    FOREIGN KEY (kanji_id) REFERENCES kanji (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE srs_cards (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  item_type ENUM('vocab', 'kanji') NOT NULL,
  item_id INT UNSIGNED NOT NULL COMMENT 'Merujuk ke vocabulary.id atau kanji.id',
  ease_factor DECIMAL(4,2) NOT NULL DEFAULT 2.50,
  interval_days INT UNSIGNED NOT NULL DEFAULT 0,
  repetitions INT UNSIGNED NOT NULL DEFAULT 0,
  due_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  first_reviewed_at DATETIME NULL COMMENT 'Diisi saat kartu pertama kali direview (untuk kuota kartu baru harian)',
  last_reviewed_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_srs_user_item (user_id, item_type, item_id),
  KEY idx_srs_user_due (user_id, due_at),
  KEY idx_srs_user_first_rev (user_id, first_reviewed_at),
  CONSTRAINT fk_srs_cards_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

---

## 5. Struktur Direktori Database & Aturan Seeding (`apps/api`)

Seluruh file terkait database ditempatkan secara terorganisasi di dalam `apps/api` dan `packages/shared`:

```text
apps/api/
├─ migrations/                  # DDL SQL murni (dieksekusi berurutan oleh scripts/migrate.ts)
│  ├─ 001_init.sql
│  ├─ 002_auth.sql
│  ├─ 003_kana.sql
│  ├─ 004_quiz_kana.sql
│  ├─ 005_grammar.sql
│  ├─ 006_grammar_questions.sql
│  ├─ 007_vocab_kanji_srs.sql
│  └─ 008_username_auth.sql
├─ seed/                        # Sumber data materi JSON
│  ├─ kana.json
│  ├─ kana_words.json
│  ├─ grammar_lessons.json
│  ├─ grammar_questions.json
│  ├─ vocabulary.json
│  └─ kanji.json
├─ scripts/
│  ├─ migrate.ts                # CLI: npm run db:migrate -w apps/api
│  └─ seed.ts                   # CLI: npm run db:seed -w apps/api
└─ src/
   ├─ db/
   │  ├─ pool.ts                # Singleton pool mysql2/promise
   │  └─ tx.ts                  # Helper transaksi (withTransaction)
   └─ modules/<modul>/
      └─ <modul>.repo.ts        # Satu-satunya lapisan tempat query SQL ditulis
```

**Aturan Eksekusi Seeding (`apps/api/scripts/seed.ts`):**
1. **Seeding 1 Akun Admin (`users` dengan `role = 'admin'`)**:
   - Script `seed.ts` membaca `ADMIN_USERNAME`, `ADMIN_PASSWORD`, dan `ADMIN_DISPLAY_NAME` dari `process.env` (file `apps/api/.env`).
   - Akun admin lama dengan `username` berbeda dihapus terlebih dahulu dalam transaksi agar database selalu memiliki tepat **1 akun admin**, kemudian password di-hash menggunakan `bcrypt` (`BCRYPT_ROUNDS`) dan di-upsert ke tabel `users`:
     ```sql
     DELETE FROM users WHERE role = 'admin' AND username <> ?;
     INSERT INTO users (username, password_hash, display_name, role)
     VALUES (?, ?, ?, 'admin')
     ON DUPLICATE KEY UPDATE
       password_hash = VALUES(password_hash),
       display_name = VALUES(display_name),
       role = 'admin';
     ```
   - **Dilarang keras** menuliskan password admin asli di file `.sql`, `seed/*.json`, atau `.env.example`.
2. Semua data materi disimpan dalam file JSON di `apps/api/seed/`.
3. Sebelum memasukkan data ke MySQL, script `seed.ts` **wajib memvalidasi** seluruh isi JSON menggunakan skema Zod dari `packages/shared/src/schemas/`. Jika ada satu baris tidak valid, script berhenti dan mencetak lokasi error.
4. Gunakan `INSERT INTO ... ON DUPLICATE KEY UPDATE ...` berdasarkan *unique key* masing-masing tabel agar `npm run db:seed -w apps/api` aman dijalankan berulang kali tanpa menduplikasi data atau merusak `id` yang sudah dirujuk oleh `srs_cards`.
