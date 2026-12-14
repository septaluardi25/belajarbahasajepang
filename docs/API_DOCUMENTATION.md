# Dokumentasi Kontrak Data & Adapter Client-Side: Samido

> **Status Arsitektur Aktif (Keputusan [PRD.md D23](./PRD.md) — 6 Desember 2026):**
> Proyek Samido telah beralih ke **100% Static Frontend-Only SPA tanpa login dan tanpa server `/api/v1`**.
> - Seluruh 5 adapter frontend (`apps/web/src/features/*/api/*.api.ts`) tetap mempertahankan tipe DTO dari `@samido/shared`, namun membaca materi langsung dari 7 JSON statis (`apps/web/public/data/*.json` termasuk `thematic_lessons.json` via `apps/web/src/lib/static-data.ts` + TanStack Query `staleTime: Infinity`) dan menyimpan seluruh state pengguna secara lokal ke `localStorage` melalui Zustand `persist`:
>   - `samido_progress_v1` (`progress.store.ts`) — progres baris Kana, Bab Tata Bahasa, & Modul Pelajaran Tematik (`completedThematicSlugs`).
>   - `samido_srs_v1` (`srs.store.ts`) — dek & jadwal SM-2 SRS untuk `vocab`, `kanji`, dan `thematic` (kuota harian WIB `UTC+7`).
>   - `samido_quiz_history_v1` (`quiz-history.store.ts`) — sesi, jawaban, evaluasi, & riwayat kuis untuk 3 jenis `QuizKind` (`kana | grammar | vocabulary`, maks. 200 sesi). Tes Kosakata (`vocabQuizConfigSchema`: `scope: "chapters" | "thematic"`, `chapters`, `thematicSlugs`, `direction: "jp_to_id" | "id_to_jp"`, `count: 10 | 15 | 20`) berjalan di `/tes/kosakata/:id` & `/tes/kosakata/:id/hasil`, dan `RecentQuizSummaryDto.kind` menerima ketiga nilai `QuizKind`.
>   - `samido_ui_preferences` (`preference.store.ts`) — `showFurigana`, `showRomaji`, `dailyNewCards` (`5..30`), dan `theme` (`light | dark`, diinisialisasi anti-FOUC via `public/theme-init.js`).
> - Seluruh mesin logika murni berjalan di client-side (`apps/web/src/lib/romaji-normalize.ts`, `sm2.ts`, `quiz-engine.ts`, `progress-summary.ts`). *(Catatan D25/D26: field `nextAction` pada `progress-summary.ts` / §8.2 tetap dihitung dan diuji untuk kompatibilitas kontrak, namun kartu rekomendasinya tidak lagi ditampilkan di UI Dasbor.)*
>
> *Kontrak endpoint REST `/api/v1` di bawah ini dipertahankan sebagai arsip historis & acuan struktur DTO respons.*

---

| Item | Nilai |
|---|---|
| Base URL (Lokal & Production) | `/api/v1` |
| Format Pertukaran Data | `application/json; charset=utf-8` |
| Autentikasi | Access Token JWT (`Authorization: Bearer <token>`) + Refresh Token JWT di `httpOnly` Cookie |
| Validasi Input | Semua `body`, `query`, dan `params` divalidasi dengan skema Zod dari `packages/shared` |
| Dokumen Terkait | [PRD.md](./PRD.md) · [DATABASE_DESIGN.md](./DATABASE_DESIGN.md) · [DEVELOPMENT_PLAN.md](./DEVELOPMENT_PLAN.md) |

---

## 1. Standar Respons & Kode Error

### 1.1 Amplop Respons (Envelope)
- **Sukses (200 / 201):**
  ```json
  {
    "data": { ... }
  }
  ```
- **Gagal (4xx / 5xx):**
  ```json
  {
    "error": {
      "code": "VALIDATION_ERROR",
      "message": "Input tidak valid.",
      "details": [
        { "path": "username", "message": "Username hanya boleh huruf kecil, angka, dan underscore (_)" }
      ]
    }
  }
  ```
> **Aturan Keamanan Production:** Jika `NODE_ENV === 'production'`, error `500` hanya boleh mengembalikan `{ "error": { "code": "INTERNAL_ERROR", "message": "Terjadi kesalahan pada server." } }` tanpa *stack trace* atau pesan error SQL mentah.

### 1.2 Daftar Kode Error Standar
| HTTP Status | `error.code` | Kapan Digunakan |
|---|---|---|
| `400` | `VALIDATION_ERROR` | Payload body, query, atau params gagal validasi Zod |
| `401` | `UNAUTHORIZED` | Access token tidak ada, kedaluwarsa, atau refresh token tidak valid/dicabut |
| `401` | `INVALID_CREDENTIALS` | Username atau password salah saat login |
| `403` | `FORBIDDEN` | Mengakses resource yang tidak diizinkan |
| `404` | `NOT_FOUND` | Endpoint atau data (kana, bab, kanji, sesi tes milik user) tidak ditemukan |
| `409` | `USERNAME_TAKEN` | Username sudah digunakan saat registrasi |
| `409` | `QUIZ_ALREADY_FINISHED` | Mengirim jawaban ke sesi tes yang sudah diselesaikan |
| `429` | `RATE_LIMITED` | Melewati batas percobaan login (5 kali / 15 menit per IP + username) |
| `500` | `INTERNAL_ERROR` | Kesalahan tak terduga di server |

### 1.3 Pemetaan Modul Backend & Skema Shared
Setiap kelompok endpoint wajib diimplementasikan di dalam modul terisolasi sesuai struktur di [DEVELOPMENT_PLAN.md §3.1](./DEVELOPMENT_PLAN.md):

| Prefix Endpoint | Modul Backend (`apps/api/src/modules/`) | File Skema Zod (`packages/shared/src/schemas/`) | Fitur Frontend (`apps/web/src/features/`) |
|---|---|---|---|
| `/api/v1/health` | `modules/health/` | `common.schema.ts` | — |
| `/api/v1/auth/*` | `modules/auth/` | `auth.schema.ts` | `features/auth/` |
| `/api/v1/users/*` | `modules/users/` | `auth.schema.ts` | `features/auth/`, `stores/preference.store.ts` |
| `/api/v1/kana/*` | `modules/kana/` | `kana.schema.ts` | `features/kana/` |
| `/api/v1/quizzes/*` | `modules/quiz/` | `quiz.schema.ts` | `features/kana-test/`, `features/grammar-test/`, `features/dashboard/` |
| `/api/v1/grammar/*` | `modules/grammar/` | `grammar.schema.ts` | `features/grammar/` |
| `/api/v1/vocabulary` | `modules/vocabulary/` | `vocab-kanji.schema.ts` | `features/vocabulary/` |
| `/api/v1/kanji/*` | `modules/kanji/` | `vocab-kanji.schema.ts` | `features/kanji/` |
| `/api/v1/srs/*` | `modules/srs/` | `srs.schema.ts` | `features/srs/` |
| `/api/v1/progress/*` | `modules/progress/` | `progress.schema.ts` | `features/dashboard/`, `features/kana/`, `features/grammar/` |

---

## 2. Kesehatan Server (Health Check)

### `GET /api/v1/health`
Memeriksa apakah Serverless Function Express aktif dan koneksi pool MySQL Railway berhasil menjalankan `SELECT 1`.
- **Auth:** Publik
- **Respons `200`:**
  ```json
  {
    "data": {
      "ok": true,
      "db": true
    }
  }
  ```

---

## 3. Autentikasi & Pengaturan Pengguna

### 3.1 `POST /api/v1/auth/register`
Mendaftarkan pengguna baru dan langsung memulai sesi login (mengirim access token di body + refresh token di cookie).
- **Auth:** Publik
- **Body:**
  ```json
  {
    "displayName": "Rina",
    "username": "rina_n5",
    "password": "passwordMinimal8"
  }
  ```
  - Validasi Zod: `displayName` 2–100 karakter (`trim`), `username` 3–30 karakter `^[a-z0-9_]+$` (`trim().toLowerCase()`), `password` 8–72 karakter.
- **Header Respons:**
  `Set-Cookie: samido_rt=<jwt>; HttpOnly; Secure; SameSite=Strict; Path=/api/v1/auth; Max-Age=604800` (`Secure` aktif saat `NODE_ENV === 'production'`).
- **Respons `201`:**
  ```json
  {
    "data": {
      "accessToken": "eyJhbGciOi...",
      "user": {
        "id": 1,
        "username": "rina_n5",
        "displayName": "Rina",
        "role": "student",
        "dailyNewCards": 10,
        "showFurigana": true,
        "showRomaji": true
      }
    }
  }
  ```
  - **Catatan Keamanan Peran (`role`):** Endpoint publik `POST /api/v1/auth/register` **selalu** menetapkan `role: "student"` dan menolak/mengabaikan field `role` dari body request. Akun dengan `role: "admin"` (1 akun admin) hanya dibuat melalui script seed server (`npm run db:seed -w apps/api`) dari variabel environment `ADMIN_USERNAME` & `ADMIN_PASSWORD`.
- **Error:** `400 VALIDATION_ERROR`, `409 USERNAME_TAKEN`.

### 3.2 `POST /api/v1/auth/login`
Autentikasi dengan username & password. Dibatasi **5 percobaan gagal per 15 menit** per kombinasi `IP + username` (disimpan di tabel `rate_limits`).
- **Auth:** Publik
- **Body:**
  ```json
  {
    "username": "rina_n5",
    "password": "passwordMinimal8"
  }
  ```
- **Header Respons:** `Set-Cookie: samido_rt=<jwt>; ...`
- **Respons `200`:** Sama seperti `201` pada register.
- **Error:** `401 INVALID_CREDENTIALS` (pesan selalu *"Username atau password salah"*), `429 RATE_LIMITED`.

### 3.3 `POST /api/v1/auth/refresh`
Merotasi refresh token dari cookie `samido_rt` dan menerbitkan access token baru.
- **Auth:** Cookie `samido_rt`
- **Aturan Keamanan Rotasi:**
  1. Cari `SHA-256(samido_rt)` di tabel `refresh_tokens`.
  2. Jika ditemukan tetapi `revoked_at IS NOT NULL` (token lama dipakai ulang / indikasi pencurian token): **cabut semua** token dengan `family_id` yang sama (`UPDATE refresh_tokens SET revoked_at = NOW() WHERE family_id = ?`), hapus cookie, dan kembalikan `401 UNAUTHORIZED`.
  3. Jika valid dan belum kedaluwarsa: set `revoked_at = NOW()` pada token lama, buat refresh token baru dengan `family_id` yang sama, set cookie baru, dan kembalikan access token baru.
- **Respons `200`:**
  ```json
  {
    "data": {
      "accessToken": "eyJhbGciOi...",
      "user": {
        "id": 1,
        "username": "rina_n5",
        "displayName": "Rina",
        "role": "student",
        "dailyNewCards": 10,
        "showFurigana": true,
        "showRomaji": true
      }
    }
  }
  ```

### 3.4 `POST /api/v1/auth/logout`
Mencabut refresh token aktif dan menghapus cookie `samido_rt`.
- **Auth:** Cookie `samido_rt` (tetap mengembalikan `200` meskipun cookie sudah tidak ada)
- **Respons `200`:**
  ```json
  {
    "data": { "loggedOut": true }
  }
  ```

### 3.5 `GET /api/v1/auth/me`
Mengambil profil pengguna yang sedang login (baik `student` maupun `admin`).
- **Auth:** Bearer Token
- **Respons `200`:**
  ```json
  {
    "data": {
      "id": 1,
      "username": "rina_n5",
      "displayName": "Rina",
      "role": "student",
      "dailyNewCards": 10,
      "showFurigana": true,
      "showRomaji": true
    }
  }
  ```

### 3.6 `PATCH /api/v1/users/me/settings`
Memperbarui preferensi belajar pengguna.
- **Auth:** Bearer Token
- **Body (semua field opsional, minimal 1 field dikirim):**
  ```json
  {
    "dailyNewCards": 15,
    "showFurigana": true,
    "showRomaji": false
  }
  ```
  - Validasi Zod: `dailyNewCards` integer `5..30`, `showFurigana` boolean, `showRomaji` boolean.
- **Respons `200`:** Mengembalikan objek `user` terbaru (sama seperti `GET /auth/me`).

---

## 4. Fitur 1: Belajar Hiragana & Katakana

### 4.1 `GET /api/v1/kana`
Mengambil seluruh daftar huruf kana untuk satu aksara, dikelompokkan berdasarkan kategori, beserta daftar baris (`row_key`) yang sudah ditandai selesai jika pengguna menyertakan Bearer token.
- **Auth:** Publik (opsional Bearer Token untuk menyertakan `completedRows`)
- **Query Params:**
  - `script`: `'hiragana'` | `'katakana'` (wajib)
- **Respons `200`:**
  ```json
  {
    "data": {
      "script": "hiragana",
      "completedRows": ["a", "ka"],
      "items": [
        {
          "id": 1,
          "script": "hiragana",
          "char": "あ",
          "romaji": "a",
          "rowKey": "a",
          "colKey": "a",
          "category": "gojuon",
          "counterpartChar": "ア",
          "sortOrder": 1
        }
      ]
    }
  }
  ```

### 4.2 `GET /api/v1/kana/:script/:char`
Mengambil detail satu huruf kana beserta contoh kata dan catatan huruf mirip.
- **Auth:** Publik
- **Path Params:**
  - `script`: `'hiragana'` | `'katakana'`
  - `char`: karakter kana (URL-encoded, mis. `%E3%81%97` untuk `し`)
- **Respons `200`:**
  ```json
  {
    "data": {
      "id": 12,
      "script": "hiragana",
      "char": "し",
      "romaji": "shi",
      "rowKey": "sa",
      "colKey": "i",
      "category": "gojuon",
      "counterpartChar": "シ",
      "confusionNote": "Pada katakana, シ (shi) memiliki dua goresan kecil yang lebih mendatar dan disapu dari bawah ke atas, sedangkan ツ (tsu) goresannya lebih tegak dan disapu dari atas ke bawah.",
      "examples": [
        { "word": "しお", "romaji": "shio", "meaningId": "garam" },
        { "word": "すし", "romaji": "sushi", "meaningId": "sushi" }
      ]
    }
  }
  ```
- **Error:** `404 NOT_FOUND`.

---

## 5. Fitur 2 & 4: Sesi Tes (Kana & Tata Bahasa)

### 5.1 `POST /api/v1/quizzes`
Membuat sesi tes baru (`kana` atau `grammar`) atau mengulangi soal-soal yang salah dari sesi sebelumnya (`retryFromSessionId`).
- **Auth:** Bearer Token
- **Body (Varian 1 — Tes Kana Baru):**
  ```json
  {
    "kind": "kana",
    "config": {
      "mode": "mixed",
      "level": 2,
      "count": 20,
      "answerType": "mixed"
    }
  }
  ```
  - `mode`: `'hiragana'` | `'katakana'` | `'mixed'`
  - `level`: `1` | `2` | `3` | `4`
  - `count`: `10` | `20` | `30`
  - `answerType`: `'mcq'` | `'typing'` | `'mixed'`
- **Body (Varian 2 — Tes Tata Bahasa Baru):**
  ```json
  {
    "kind": "grammar",
    "config": {
      "scope": "chapters",
      "chapters": [1, 2, 3],
      "topic": null,
      "count": 15
    }
  }
  ```
  - `scope`: `'chapters'` | `'topic'`
  - `chapters`: array integer `1..25` (wajib jika `scope === 'chapters'`)
  - `topic`: `'particle'` | `'verb'` | `'adjective'` | `null` (wajib jika `scope === 'topic'`)
  - `count`: `10` | `15` | `20`
- **Body (Varian 3 — Ulangi Soal yang Salah):**
  ```json
  {
    "kind": "kana",
    "config": {
      "retryFromSessionId": 105
    }
  }
  ```
  - Server memeriksa bahwa sesi `105` adalah milik user yang sedang login, mengambil soal-soal yang dijawab salah (atau belum dijawab), lalu membuat sesi baru dengan soal-soal tersebut.
- **Respons `201` (TANPA kunci jawaban):**
  ```json
  {
    "data": {
      "sessionId": 106,
      "kind": "kana",
      "total": 20,
      "questions": [
        {
          "index": 0,
          "questionType": "mcq",
          "topic": "kana",
          "prompt": "さくら",
          "options": ["sakura", "zakura", "takura", "makura"]
        },
        {
          "index": 1,
          "questionType": "typing",
          "topic": "kana",
          "prompt": "しんぶん",
          "options": null
        }
      ]
    }
  }
  ```

### 5.2 `POST /api/v1/quizzes/:id/answers`
Mengirim jawaban untuk satu soal dalam sesi tes dan mendapatkan umpan balik langsung dari server.
- **Auth:** Bearer Token (wajib pemilik sesi `:id`, jika bukan miliknya kembalikan `404 NOT_FOUND`)
- **Body:**
  ```json
  {
    "index": 1,
    "answer": "shimbun"
  }
  ```
- **Respons `200`:**
  ```json
  {
    "data": {
      "index": 1,
      "isCorrect": true,
      "correctAnswer": "shinbun",
      "explanation": "しんぶん (shinbun) = koran / surat kabar",
      "lessonChapter": null
    }
  }
  ```
- **Catatan Idempotensi:** Jika `session_id` + `question_index` sudah pernah dijawab, server mengembalikan hasil jawaban yang sudah tercatat tanpa menambah skor `correct` dua kali.

### 5.3 `POST /api/v1/quizzes/:id/finish`
Menandai sesi tes selesai, menghitung skor akhir serta durasi (`duration_seconds`).
- **Auth:** Bearer Token (wajib pemilik sesi)
- **Respons `200`:** Mengembalikan objek hasil lengkap (sama dengan `GET /api/v1/quizzes/:id`).

### 5.4 `GET /api/v1/quizzes/:id`
Mengambil ringkasan hasil sesi tes, rincian skor per topik, daftar soal yang salah, dan rekomendasi bab untuk diulang (topik/bab dengan akurasi < 60%).
- **Auth:** Bearer Token (wajib pemilik sesi)
- **Respons `200`:**
  ```json
  {
    "data": {
      "sessionId": 106,
      "kind": "grammar",
      "config": { "scope": "chapters", "chapters": [1, 2], "count": 10 },
      "total": 10,
      "correct": 7,
      "scorePercent": 70,
      "durationSeconds": 145,
      "startedAt": "2026-11-23T08:00:00.000Z",
      "finishedAt": "2026-11-23T08:02:25.000Z",
      "topicBreakdown": [
        { "topic": "particle", "total": 5, "correct": 2, "accuracyPercent": 40 },
        { "topic": "verb", "total": 5, "correct": 5, "accuracyPercent": 100 }
      ],
      "recommendedChapters": [1, 2],
      "wrongItems": [
        {
          "index": 2,
          "prompt": "{私|わたし} ＿ {学生|がくせい}です。",
          "userAnswer": "を",
          "correctAnswer": "は",
          "explanation": "Partikel は menandai topik kalimat (Saya).",
          "lessonChapter": 1
        }
      ]
    }
  }
  ```

### 5.5 `GET /api/v1/quizzes`
Mengambil riwayat sesi tes yang sudah selesai (`finished_at IS NOT NULL`) untuk ditampilkan di TanStack Table.
- **Auth:** Bearer Token
- **Query Params:**
  - `kind`: `'kana'` | `'grammar'` (opsional)
  - `page`: integer ≥ 1 (default `1`)
  - `pageSize`: `10` | `20` | `50` (default `10`)
  - `sort`: `'date_desc'` | `'date_asc'` | `'score_desc'` | `'score_asc'` (default `'date_desc'`)
- **Respons `200`:**
  ```json
  {
    "data": {
      "items": [
        {
          "sessionId": 106,
          "kind": "grammar",
          "config": { "scope": "chapters", "chapters": [1, 2] },
          "total": 10,
          "correct": 7,
          "scorePercent": 70,
          "durationSeconds": 145,
          "finishedAt": "2026-11-23T08:02:25.000Z"
        }
      ],
      "pagination": {
        "page": 1,
        "pageSize": 10,
        "totalItems": 1,
        "totalPages": 1
      }
    }
  }
  ```

---

## 6. Fitur 3: Tata Bahasa Dasar N5

### 6.1 `GET /api/v1/grammar/lessons`
Mengambil daftar seluruh bab tata bahasa (Bab 1–25) beserta status selesai pengguna (jika login) dan opsi filter poin berdasarkan topik (`particle`, `verb`, `adjective`).
- **Auth:** Publik (opsional Bearer Token untuk `isCompleted`)
- **Query Params:**
  - `topic`: `'particle'` | `'verb'` | `'adjective'` (opsional; jika diisi, mengembalikan poin-poin tata bahasa lintas bab untuk tab "Fokus Partikel" / "Konjugasi Verba & Kata Sifat")
- **Respons `200`:**
  ```json
  {
    "data": {
      "lessons": [
        {
          "chapter": 1,
          "slug": "perkenalan-dan-kalimat-nominal",
          "title": "Perkenalan & Kalimat Nominal (です)",
          "summary": "Pola N1 は N2 です, bentuk negatif じゃありません, dan kalimat tanya か.",
          "isCompleted": true
        }
      ],
      "points": []
    }
  }
  ```

### 6.2 `GET /api/v1/grammar/lessons/:chapter`
Mengambil detail satu bab tata bahasa beserta seluruh blok penjelasan, diagram S-O-P vs S-P-O, dan tabel konjugasi.
- **Auth:** Publik (opsional Bearer Token untuk `isCompleted`)
- **Path Params:** `chapter` (integer `1..25`)
- **Respons `200`:**
  ```json
  {
    "data": {
      "chapter": 1,
      "slug": "perkenalan-dan-kalimat-nominal",
      "title": "Perkenalan & Kalimat Nominal (です)",
      "summary": "Pola N1 は N2 です, bentuk negatif じゃありません, dan kalimat tanya か.",
      "isCompleted": false,
      "points": [
        {
          "id": 1,
          "topic": "particle",
          "title": "Partikel Topik は (wa) & Kopula です",
          "pattern": "N1 は N2 です",
          "content": [
            { "type": "text", "md": "Partikel **は** (dibaca *wa*) menandai topik kalimat." },
            {
              "type": "example",
              "jp": [
                { "t": "{私|わたし}", "role": "S" },
                { "t": "は", "role": "particle" },
                { "t": "{学生|がくせい}です", "role": "P" }
              ],
              "romaji": "watashi wa gakusei desu",
              "id": [
                { "t": "Saya", "role": "S" },
                { "t": "adalah mahasiswa", "role": "P" }
              ]
            }
          ]
        }
      ]
    }
  }
  ```

---

## 7. Fitur 5: Kosakata, Kanji, dan Hafalan SRS

### 7.1 `GET /api/v1/vocabulary`
Mengambil daftar kosakata untuk bab tertentu.
- **Auth:** Publik (opsional Bearer Token untuk `inSrsDeck: boolean`)
- **Query Params:** `lesson` (integer `1..25`, wajib)
- **Respons `200`:**
  ```json
  {
    "data": {
      "lesson": 1,
      "inSrsDeck": true,
      "items": [
        {
          "id": 1,
          "lessonId": 1,
          "kana": "わたし",
          "kanji": "私",
          "romaji": "watashi",
          "meaningId": "saya",
          "partOfSpeech": "noun"
        }
      ]
    }
  }
  ```

### 7.2 `GET /api/v1/kanji`
Mengambil daftar seluruh kanji N5, dapat difilter berdasarkan kelompok bertahap (`group`).
- **Auth:** Publik
- **Query Params:** `group` (opsional: `angka`, `waktu`, `orang_tubuh`, `alam`, `arah_tempat`, `verba_dasar`, `sifat_dasar`)
- **Respons `200`:**
  ```json
  {
    "data": {
      "items": [
        {
          "id": 1,
          "character": "日",
          "meaningId": "hari, matahari",
          "onyomi": ["ニチ", "ジツ"],
          "kunyomi": ["ひ", "-び", "-か"],
          "strokeCount": 4,
          "groupKey": "waktu",
          "kanjivgFile": "065e5.svg"
        }
      ]
    }
  }
  ```

### 7.3 `GET /api/v1/kanji/:char`
Mengambil detail lengkap satu karakter kanji beserta contoh kata (onyomi & kunyomi) dan path file SVG KanjiVG.
- **Auth:** Publik
- **Path Params:** `char` (1 karakter kanji, URL-encoded)
- **Respons `200`:**
  ```json
  {
    "data": {
      "id": 1,
      "character": "日",
      "meaningId": "hari, matahari",
      "onyomi": ["ニチ", "ジツ"],
      "kunyomi": ["ひ", "-び", "-か"],
      "strokeCount": 4,
      "groupKey": "waktu",
      "kanjivgFile": "065e5.svg",
      "examples": [
        { "word": "日本", "reading": "にほん", "romaji": "nihon", "meaningId": "Jepang", "readingType": "on" },
        { "word": "日曜日", "reading": "にちようび", "romaji": "nichiyoubi", "meaningId": "hari Minggu", "readingType": "on" },
        { "word": "休日", "reading": "きゅうじつ", "romaji": "kyuujitsu", "meaningId": "hari libur", "readingType": "on" },
        { "word": "日", "reading": "ひ", "romaji": "hi", "meaningId": "matahari / hari", "readingType": "kun" }
      ]
    }
  }
  ```

### 7.4 `POST /api/v1/srs/decks`
Menambahkan seluruh kosakata dari satu bab atau seluruh kanji dari satu kelompok ke dalam antrean kartu SRS pengguna (menggunakan `INSERT IGNORE` agar kartu yang sudah ada tidak terduplikasi).
- **Auth:** Bearer Token
- **Body:**
  ```json
  {
    "source": "lesson",
    "ref": "1"
  }
  ```
  - `source`: `'lesson'` (ref = `"1"`..`"25"`) | `'kanji_group'` (ref = `group_key`)
- **Respons `201`:**
  ```json
  {
    "data": {
      "addedCount": 25
    }
  }
  ```

### 7.5 `GET /api/v1/srs/due`
Mengambil antrean kartu SRS untuk sesi review hari ini:
1. Semua kartu *review* yang jatuh tempo (`first_reviewed_at IS NOT NULL AND due_at <= NOW()`).
2. Ditambah kartu *baru* (`first_reviewed_at IS NULL`) sebanyak sisa kuota harian (`MAX(0, user.daily_new_cards - newReviewedToday)`).
- **Auth:** Bearer Token
- **Respons `200`:**
  ```json
  {
    "data": {
      "dueReviewCount": 12,
      "newAvailableToday": 6,
      "cards": [
        {
          "cardId": 501,
          "itemType": "vocab",
          "isNew": false,
          "front": {
            "primary": "食べる",
            "secondary": "たべる"
          },
          "back": {
            "meaningId": "makan",
            "romaji": "taberu",
            "detail": "Verba Grup II"
          }
        },
        {
          "cardId": 540,
          "itemType": "kanji",
          "isNew": true,
          "front": {
            "primary": "日",
            "secondary": "4 goresan"
          },
          "back": {
            "meaningId": "hari, matahari",
            "romaji": "ON: ニチ, ジツ · KUN: ひ, -び, -か",
            "detail": "Contoh: 日本 (にほん) = Jepang"
          }
        }
      ]
    }
  }
  ```

### 7.6 `POST /api/v1/srs/reviews`
Mengirim penilaian satu kartu SRS dan memperbarui jadwal menggunakan algoritma SM-2.
- **Auth:** Bearer Token (wajib pemilik `cardId`)
- **Body:**
  ```json
  {
    "cardId": 501,
    "grade": "good"
  }
  ```
  - `grade`: `'again'` (q=0, Lupa) | `'hard'` (q=3, Sulit) | `'good'` (q=4, Ingat) | `'easy'` (q=5, Mudah)
- **Respons `200`:**
  ```json
  {
    "data": {
      "cardId": 501,
      "intervalDays": 6,
      "easeFactor": 2.5,
      "repetitions": 2,
      "dueAt": "2026-11-29T08:15:00.000Z"
    }
  }
  ```

---

## 8. Progres Belajar & Dashboard

### 8.1 `POST /api/v1/progress`
Menandai satu baris kana atau satu bab tata bahasa sebagai selesai (atau membatalkan tanda selesai jika `completed: false`).
- **Auth:** Bearer Token
- **Body:**
  ```json
  {
    "area": "kana_row",
    "refKey": "hiragana:ka",
    "completed": true
  }
  ```
  - `area`: `'kana_row'` | `'grammar_chapter'`
  - `refKey`: untuk `kana_row` formatnya `hiragana:<row_key>` atau `katakana:<row_key>`; untuk `grammar_chapter` formatnya `chapter:<1..25>`.
- **Respons `200`:**
  ```json
  {
    "data": {
      "area": "kana_row",
      "refKey": "hiragana:ka",
      "completed": true
    }
  }
  ```

### 8.2 `GET /api/v1/progress/summary`
Mengambil ringkasan progres untuk halaman `/dasbor` beserta rekomendasi langkah berikutnya.
- **Auth:** Bearer Token
- **Respons `200`:**
  ```json
  {
    "data": {
      "hiraganaRowsCompleted": 5,
      "hiraganaRowsTotal": 11,
      "katakanaRowsCompleted": 0,
      "katakanaRowsTotal": 11,
      "grammarChaptersCompleted": 2,
      "grammarChaptersTotal": 25,
      "srsDueCount": 8,
      "srsTotalCards": 50,
      "recentQuizzes": [
        {
          "sessionId": 106,
          "kind": "kana",
          "scorePercent": 85,
          "finishedAt": "2026-11-23T08:02:25.000Z"
        }
      ],
      "nextAction": {
        "title": "Selesaikan 8 kartu hafalan hari ini",
        "description": "Ada 8 kartu kosakata & kanji yang jatuh tempo untuk diulang.",
        "href": "/hafalan"
      }
    }
  }
  ```
- **Aturan Prioritas `nextAction` (berurutan):**
  1. Jika `hiraganaRowsCompleted < hiraganaRowsTotal` → arahkan ke `/kana/hiragana`.
  2. Jika `katakanaRowsCompleted < katakanaRowsTotal` → arahkan ke `/kana/katakana`.
  3. Jika `srsDueCount > 0` → arahkan ke `/hafalan`.
  4. Jika `grammarChaptersCompleted < grammarChaptersTotal` → arahkan ke `/tata-bahasa/<bab_berikutnya>`.
  5. Selain itu → arahkan ke `/tes/tata-bahasa`.
