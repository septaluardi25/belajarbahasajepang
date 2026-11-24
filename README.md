# Samido (`紙道`) — Platform Belajar Bahasa Jepang (Nol s.d. JLPT N5)

Samido adalah aplikasi **Website Responsif** (desktop web `1280px+` dan mobile web browser `360px+`) untuk pembelajar Indonesia yang ingin menguasai bahasa Jepang secara terstruktur dari nol hingga setara **JLPT N5** dengan gaya editorial **"Kertas & Tinta"** (*renshū-chō* & *genkō yōshi*).

---

## Fitur Utama

1. **Belajar Hiragana & Katakana (`/kana/hiragana`, `/kana/katakana`)**
   - Peta lengkap Gojūon (46 huruf × 2 aksara), Dakuten, Handakuten, Yōon, Sokuon, dan tanda vokal panjang (`ー`).
   - Detail huruf dengan grid *genkō yōshi*, tombol pelafalan Web Speech API (`ja-JP`), tautan pasangan aksara (`あ ↔ ア`), catatan huruf mirip (`シ/ツ`, `ソ/ン`, `ぬ/め`, `わ/れ/ね`), dan pelacakan progres per baris.
2. **Tes Membaca Kata Gabungan Kana (`/tes/kana`)**
   - Mode **Hiragana**, **Katakana**, atau **Campuran (50/50)**; Level **1–4** (≥ 60 kata per `(aksara, level)`); format **Pilihan Ganda**, **Ketik**, atau **Campuran**.
   - Penilaian ketik toleran Hepburn/Kunrei (`shi/si`, `tsu/tu`, `shinbun/shimbun`, `koohii/kōhī`) di server, dukungan penuh keyboard, dan fitur **Ulangi yang Salah**.
3. **Tata Bahasa Dasar N5 (`/tata-bahasa`, `/tata-bahasa/:bab`)**
   - 25 bab orisinal mengikuti cakupan Minna no Nihongo I (Bab 1–25).
   - **Diagram Kalimat S-O-P vs S-P-O**, modul fokus 6 partikel dasar (`は, が, を, に, で, へ`) beserta tabel perbandingan (`は vs が`, `に vs で`, `に vs へ`), dan toggle **Furigana** & **Romaji**.
4. **Tes Tata Bahasa (`/tes/tata-bahasa`)**
   - ≥ 15 soal per bab (total 380 soal) dalam 4 tipe: **Pilih Partikel**, **Konjugasi Live Hiragana** (`wanakana`), **Susun Kalimat S-O-P**, dan **Pilihan Ganda** — seluruhnya dapat dioperasikan penuh dengan keyboard.
   - Evaluasi skor per topik dan rekomendasi bab untuk akurasi `< 60%`.
5. **Kosakata, 100 Kanji N5, Animasi KanjiVG & Hafalan SRS (`/kosakata`, `/kanji`, `/hafalan`)**
   - 650 kosakata inti (Bab 1–25, ≥ 25 kata/bab) dan 100 kanji N5 dalam 7 kelompok bertahap lengkap dengan **Onyomi** (katakana), **Kunyomi** (hiragana bertitik okurigana), halaman konsep [Onyomi & Kunyomi](/kanji/onyomi-kunyomi), serta animasi urutan goresan SVG **KanjiVG** (Putar, Jeda, Maju 1 Goresan, Ulang, `prefers-reduced-motion`).
   - Hafalan **Spaced Repetition System (SM-2)** harian dengan kuota kartu baru WIB (`5..30` kartu/hari) dan shortcut keyboard (`Spasi` balik kartu, `1`–`4` nilai).
6. **Dasbor Progres & Riwayat Skor (`/dasbor`, `/riwayat`)**
   - Ringkasan progres real-time seluruh fitur, mesin rekomendasi langkah berikutnya (`nextAction`), dan tabel riwayat skor dengan sorting & pagination (`@tanstack/react-table`).

---

## Arsitektur Monorepo

```text
samido/
├─ api/                  # Entry point Vercel Serverless Function (/api/*)
├─ apps/
│  ├─ api/               # Express + TypeScript + mysql2 REST API (/api/v1)
│  └─ web/               # React + TypeScript + Vite + Tailwind CSS SPA
├─ packages/
│  └─ shared/            # Kontrak bersama (@samido/shared): skema Zod, konstanta & tipe DTO
├─ docs/                 # PRD.md, DESIGN.md, DATABASE_DESIGN.md, API_DOCUMENTATION.md, DEVELOPMENT_PLAN.md
└─ package.json          # npm workspaces orchestrator
```

---

## Prasyarat Pengembangan Lokal

- **Node.js 24 LTS** (`node -v` ≥ `24.0.0`) & **npm**
- **MySQL 8.x** berjalan di `localhost:3306`

---

## Panduan Setup Lokal (`localhost`)

### 1. Instal Dependensi
```bash
npm install
```

### 2. Buat Database MySQL Lokal
Masuk ke MySQL lokal Anda lalu buat database `samido`:
```sql
CREATE DATABASE IF NOT EXISTS samido
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;
```

### 3. Konfigurasi Variabel Environment (`.env`)
Salin file contoh `.env.example` dan isi dengan nilai rahasia lokal Anda sendiri (**jangan pernah meng-commit file `.env`**):

- **Backend (`apps/api/.env`):** salin dari [apps/api/.env.example](./apps/api/.env.example)
  ```env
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
  > *Gunakan generator acak (mis. `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`) untuk `JWT_ACCESS_SECRET` dan `JWT_REFRESH_SECRET`.*

- **Frontend (`apps/web/.env`):** salin dari [apps/web/.env.example](./apps/web/.env.example)
  ```env
  VITE_API_BASE_URL=/api/v1
  ```

### 4. Jalankan Migrasi & Seeding Database
```bash
# Terapkan seluruh migrasi SQL (001 s.d. 007) secara idempoten
npm run db:migrate -w apps/api

# Isi data awal (1 akun Admin dari .env, Kana, Kata Kuis Kana, 25 Bab Tata Bahasa, 380 Soal, 650 Kosakata, 100 Kanji)
npm run db:seed -w apps/api
```

### 5. Jalankan Server Pengembangan
Jalankan backend API (`http://localhost:3000`) dan frontend Vite (`http://localhost:5173`, dengan proxy `/api` ke port `3000`):
```bash
# Terminal 1 — Backend Express
npm run dev -w apps/api

# Terminal 2 — Frontend Vite
npm run dev -w apps/web
```
Atau jalankan keduanya bersamaan dari root:
```bash
npm run dev
```

---

## Perintah Pengujian & Kualitas Kode

```bash
# Type-checking TypeScript seluruh workspace
npm run typecheck

# Linting ESLint seluruh workspace
npm run lint

# Build production (API, Web, Shared)
npm run build

# Unit & Integration Test backend (node:test via tsx --test)
npm test -w apps/api

# Audit keamanan dependency production
npm audit --omit=dev
```

---

## Panduan Deployment Production (Railway + Vercel)

Samido dirancang **serverless-ready** dengan arsitektur **1 Project Vercel** (Frontend statis + Express API di `/api/*`) dan **Railway MySQL 8** (keduanya direkomendasikan di region **Singapura / `sin1`** agar latensi rendah).

### 1. Database MySQL di Railway
1. Buat project baru di [Railway](https://railway.app) dan tambahkan service **MySQL 8** pada region **Southeast Asia (Singapore)**.
2. Ambil `DATABASE_URL` publik dari dashboard Railway (**jangan simpan di repository**).
3. Jalankan migrasi dan seed ke database production dari terminal lokal Anda dengan menyetel `DATABASE_URL` production secara sementara di shell:
   ```bash
   # Contoh (PowerShell) — gunakan nilai asli hanya di sesi shell, bukan di file repo
   $env:DATABASE_URL="mysql://root:CHANGE_ME@HOST.proxy.rlwy.net:PORT/railway"
   npm run db:migrate -w apps/api
   npm run db:seed -w apps/api
   ```

### 2. Aplikasi Web + API di Vercel
1. Hubungkan repository ke **Vercel** sebagai satu project.
2. Pastikan konfigurasi `vercel.json` meneruskan `/api/(.*)` ke Serverless Function (`api/index.ts`) dan rute non-API lainnya ke `/index.html` (SPA fallback), serta menerapkan header keamanan (`Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`).
3. Atur **Environment Variables** pada dashboard Vercel (scope *Production*):
   - `NODE_ENV=production`
   - `DATABASE_URL` *(URL MySQL publik dari Railway)*
   - `DB_POOL_LIMIT=3`
   - `JWT_ACCESS_SECRET` *(minimal 32 karakter acak, berbeda dari lokal)*
   - `JWT_REFRESH_SECRET` *(minimal 32 karakter acak, berbeda dari access secret)*
   - `JWT_ACCESS_TTL=15m`
   - `JWT_REFRESH_TTL=7d`
   - `BCRYPT_ROUNDS=12`
   - `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `ADMIN_DISPLAY_NAME` *(jika menjalankan seed ulang)*
   - `VITE_API_BASE_URL=/api/v1`
4. Setelah deploy berhasil, verifikasi endpoint `GET https://<domain-anda>/api/v1/health` mengembalikan `{"data":{"ok":true,"db":"ok",...}}`.

---

## Atribusi & Lisensi Data

- **KanjiVG** oleh Ulrich Apel — data vektor urutan goresan SVG dilisensikan di bawah **CC BY-SA 3.0**.
- **KANJIDIC2 / EDRDG** — referensi bacaan Onyomi, Kunyomi, dan jumlah goresan kanji dilisensikan di bawah **CC BY-SA 4.0**.
- Seluruh atribusi lengkap tersedia di halaman `/atribusi` (dapat diakses dari footer situs).
