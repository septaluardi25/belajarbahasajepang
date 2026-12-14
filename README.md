# Samido (`紙道`) — Platform Belajar Bahasa Jepang (Nol s.d. JLPT N5)

Samido adalah aplikasi **Website Responsif 100% Static SPA** (desktop web `1280px+` dan mobile web browser `360px+`) untuk pembelajar Indonesia yang ingin menguasai bahasa Jepang secara terstruktur dari nol hingga setara **JLPT N5** dengan gaya editorial **"Kertas & Tinta"** (*renshū-chō* & *genkō yōshi*).

Seluruh fitur dapat digunakan langsung **tanpa login** — progres belajar, jadwal hafalan SRS SM-2, riwayat skor tes, dan preferensi baca disimpan otomatis di browser pengguna (`localStorage` via **Zustand `persist`**).

---

## Fitur Utama

1. **Belajar Hiragana & Katakana (`/kana/hiragana`, `/kana/katakana`)**
   - Peta lengkap Gojūon (46 huruf × 2 aksara), Dakuten, Handakuten, Yōon, Sokuon, dan tanda vokal panjang (`ー`) — total 211 entri aksara.
   - Detail huruf dengan grid *genkō yōshi*, tombol pelafalan Web Speech API (`ja-JP`), tautan pasangan aksara (`あ ↔ ア`), catatan huruf mirip lengkap (`シ/ツ`, `ソ/ン`, `ク/タ/ケ`, `ア/マ`, `コ/ユ/ヨ`, `ウ/ワ/フ/ラ`, `リ/ル`, `あ/お`, `ぬ/め`, `わ/れ/ね`), catatan partikel (`は/へ/を`), dan pelacakan progres per baris.
2. **Tes Membaca Kata Gabungan Kana (`/tes/kana`)**
   - Mode **Hiragana**, **Katakana**, atau **Campuran (50/50)**; Level **1–4** (514 kata utuh, ≥ 60 kata per `(aksara, level)`); format **Pilihan Ganda**, **Ketik**, atau **Campuran**.
   - Penilaian ketik toleran Hepburn/Kunrei (`shi/si`, `tsu/tu`, `shinbun/shimbun`, `koohii/kōhī`), dukungan penuh keyboard, dan fitur **Ulangi yang Salah**.
3. **Tata Bahasa Dasar N5 (`/tata-bahasa`, `/tata-bahasa/:bab`)**
   - 25 bab orisinal mengikuti cakupan Minna no Nihongo I (Bab 1–25).
   - **Diagram Kalimat S-O-P vs S-P-O**, modul fokus 6 partikel dasar (`は, が, を, に, で, へ`) beserta tabel perbandingan (`は vs が`, `に vs で`, `に vs へ`), tabel konjugasi verba & kata sifat (`i-keiyōshi` termasuk pengecualian `いい`, `na-keiyōshi`, *teineikei vs futsūkei*), tabel ringkas jam/menit & kata bantu bilangan, serta toggle **Furigana** & **Romaji**.
4. **Pusat Tes & Latihan Terpadu (`/tes`, `/tes?kategori=kana|kosakata|tata-bahasa`)**
   - Menyatukan **Tes Membaca Kana**, **Tes Kosakata & Tematik N5** (Bab 1–25 atau 13 modul tematik, arah Jepang↔Indonesia), dan **Tes Tata Bahasa** (388 soal, 4 tipe: Pilih Partikel, Konjugasi Live Hiragana `wanakana`, Susun Kalimat S-O-P, dan Pilihan Ganda).
   - Evaluasi skor per topik, rekomendasi bab untuk akurasi `< 60%`, dan tombol **Ulangi yang Salah**.
5. **Kosakata, Pelajaran Tematik, 106 Kanji N5, Animasi KanjiVG & Hafalan SRS (`/kosakata`, `/kosakata?tab=tematik`, `/kanji`, `/hafalan`)**
   - 650 kosakata inti (Bab 1–25, ≥ 25 kata/bab, 0 duplikat murni) serta **Tab Pelajaran Tematik (5 kelompok, 13 modul, 253 entri)** mencakup nama hari, bulan, tanggal 1–31, jam & menit, matriks waktu relatif (*minggu lalu/minggu ini/minggu depan*, dll.), angka dasar, kata bantu bilangan, warna (KS-i vs kata benda), musim & cuaca, anggota keluarga (`うち` vs `そと`), bagian tubuh, arah & posisi, serta sapaan harian.
   - **106 kanji N5** dalam 7 kelompok bertahap lengkap dengan **Onyomi** (katakana), **Kunyomi** (hiragana bertitik okurigana), halaman konsep [Onyomi & Kunyomi](/kanji/onyomi-kunyomi), serta animasi urutan goresan SVG **KanjiVG** (Putar, Jeda, Maju 1 Goresan, Ulang, `prefers-reduced-motion`).
   - Hafalan **Spaced Repetition System (SM-2)** harian untuk kartu kosakata, modul tematik, dan kanji dengan kuota kartu baru zona WIB (`UTC+7`, dapat diatur `5..30` kartu/hari) dan shortcut keyboard (`Spasi` balik kartu, `1`–`4` nilai).
6. **Dasbor Progres, Pusat Tes, Hafalan SRS, Riwayat Skor Full-Width & Dark Mode (`/dasbor`)**
   - Indikator progres **Silabus N5**, akses terpusat **Menu Tes & Latihan (3 kategori)** dan **Hafalan SRS** (baik di desktop maupun mobile 5-tab `Kana · Bahasa · Kanji · Kosakata · Dasbor`), tabel/kartu **Riwayat Skor** full-width (`@tanstack/react-table`), serta dukungan **Dark Mode (*Sumi & Washi Malam*)** anti-FOUC di header.

---

## Arsitektur Monorepo (100% Static SPA)

```text
samido/
├─ apps/
│  └─ web/                    # React + TypeScript + Vite + Tailwind CSS Static SPA
│     ├─ public/
│     │  ├─ data/             # 7 dataset materi JSON statis (lazy-fetched + cached)
│     │  └─ kanjivg/          # 106 file SVG urutan goresan KanjiVG
│     └─ src/
│        ├─ app/              # Router, Providers, AppLayout
│        ├─ components/       # UI primitives & komponen Jepang (GenkoGrid, SentenceDiagram, KanjiStrokePlayer)
│        ├─ features/         # Modul fitur + adapter data client-side
│        ├─ lib/              # Mesin logika murni (romaji-normalize, sm2, quiz-engine, progress-summary, static-data)
│        └─ stores/           # 4 Zustand persist stores (localStorage)
├─ packages/
│  └─ shared/                 # Kontrak bersama (@samido/shared): skema Zod & konstanta domain
├─ docs/                      # PRD.md, DESIGN.md, DATABASE_DESIGN.md, API_DOCUMENTATION.md, DEVELOPMENT_PLAN.md
├─ vercel.json                # Konfigurasi static build, SPA rewrite, CSP & cache header Vercel
└─ package.json               # npm workspaces orchestrator
```

### Penyimpanan Lokal (`localStorage` via Zustand `persist`)

| Key `localStorage` | Kegunaan |
|---|---|
| `samido_progress_v1` | Baris Hiragana/Katakana selesai, Bab Tata Bahasa (1–25) selesai, & Modul Pelajaran Tematik selesai |
| `samido_srs_v1` | Dek & jadwal SM-2 kartu kosakata, modul tematik, & kanji |
| `samido_quiz_history_v1` | Riwayat hingga 200 sesi tes terakhir beserta soal & jawaban |
| `samido_ui_preferences` | Preferensi Furigana, Romaji, mode tema (`light`/`dark`), dan batas kartu baru harian (`5..30`) |

---

## Prasyarat Pengembangan Lokal

- **Node.js 24 LTS** (`node -v` ≥ `24.0.0`) & **npm**
- **Tidak perlu MySQL, server backend, maupun file `.env`.**

---

## Panduan Setup Lokal (`localhost`)

### 1. Instal Dependensi
```bash
npm install
```

### 2. Jalankan Aplikasi Web
```bash
npm run dev
```
Aplikasi berjalan di **`http://localhost:5173`**.

---

## Perintah Pengujian & Kualitas Kode

```bash
# Typecheck seluruh workspace (@samido/shared & @samido/web)
npm run typecheck

# Lint (ESLint)
npm run lint

# Build produksi statis ke apps/web/dist/
npm run build

# Unit test logika murni & integritas 7 dataset JSON + 106 SVG KanjiVG (node:test via tsx)
npm test

# Pratinjau hasil build produksi (dengan header CSP ketat)
npm run preview -w apps/web

# Audit keamanan dependensi produksi
npm audit --omit=dev
```

---

## Panduan Deploy ke Vercel (Static SPA)

Proyek ini 100% statis dan siap di-deploy ke **Vercel** tanpa konfigurasi database maupun environment variables:

1. Push repositori ini ke GitHub/GitLab/Bitbucket.
2. Impor repositori di dashboard **Vercel** (tidak perlu menambahkan Environment Variables apa pun).
3. Konfigurasi di [vercel.json](./vercel.json) otomatis menangani:
   - `buildCommand`: `npm run build -w apps/web`
   - `outputDirectory`: `apps/web/dist`
   - SPA fallback rewrite ke `/index.html` untuk seluruh rute aplikasi
   - Header keamanan **Content-Security-Policy (CSP)**, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`
   - *Immutable cache* (`max-age=31536000`) untuk `/assets/*` dan `/kanjivg/*`

---

## Atribusi & Lisensi Konten

- **KanjiVG** (urutan goresan SVG): lisensi **CC BY-SA 3.0** — copyright Ulrich Apel.
- **KANJIDIC2 (EDRDG)** (data bacaan & arti kanji): lisensi **CC BY-SA 4.0**.
- Seluruh detail atribusi ditampilkan di halaman `/atribusi` pada aplikasi.
