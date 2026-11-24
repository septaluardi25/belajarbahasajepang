# PRD: Samido, Web Belajar Bahasa Jepang

| Item | Nilai |
|---|---|
| Versi | 0.4 |
| Tanggal | 23 November 2026 |
| Status | Disetujui sebagai acuan perencanaan |
| Pembaca | Junior programmer & model AI pelaksana |

## Cara membaca dokumen proyek ini
Baca berurutan. **Jangan mulai coding sebelum membaca kelima dokumen ini.**

| Urutan | Dokumen | Isi |
|---|---|---|
| 1 | **PRD.md** (dokumen ini) | *Apa* yang dibuat dan *mengapa*, dalam gambaran besar |
| 2 | [DESIGN.md](./DESIGN.md) | Aturan visual "Kertas & Tinta", aturan anti-AI-slop & daftar layar (Google Stitch) |
| 3 | [DATABASE_DESIGN.md](./DATABASE_DESIGN.md) | Skema lengkap MySQL 8 (DDL), ERD, urutan migrasi, dan aturan seeding |
| 4 | [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) | Kontrak endpoint `/api/v1`, contoh request/response JSON, dan kode error |
| 5 | [DEVELOPMENT_PLAN.md](./DEVELOPMENT_PLAN.md) | Arsitektur teknis, rincian task kecil bertahap (`F0`–`F13`), dependency antar-task, dan acceptance criteria |

> **Aturan emas untuk pelaksana:** kalau ada yang tidak jelas atau saling bertentangan antar-dokumen, **berhenti dan tanyakan**. Jangan menebak, dan jangan menambah library di luar daftar §6.

---

## 1. Ringkasan Produk
Samido adalah web untuk orang Indonesia yang ingin belajar bahasa Jepang dari nol sampai setara **JLPT N5**. Pengguna belajar dalam 5 tahap berurutan:

| # | Fitur | Inti |
|---|---|---|
| 1 | Belajar Hiragana & Katakana | Tabel huruf, cara baca, suara |
| 2 | Tes Membaca Kana | Menebak cara baca kata gabungan; sesi Hiragana, Katakana, atau Campuran |
| 3 | Tata Bahasa Dasar N5 | Pola kalimat S-O-P, partikel, konjugasi verba, kata sifat |
| 4 | Tes Tata Bahasa | Latihan soal per bab/topik |
| 5 | Kosakata & Kanji Dasar | Hafalan bertahap (SRS), onyomi/kunyomi, animasi urutan goresan |

## 2. Masalah & Tujuan
**Masalah**
- Materi berbahasa Indonesia tersebar dan jarang tersusun dari kana sampai N5.
- Orang Indonesia terbiasa pola **S-P-O** ("Saya makan roti"), sedangkan Jepang memakai **S-O-P** ("Saya roti makan", わたしは パンを たべます). Partikel sering membingungkan.
- Aplikasi hafalan umum tidak menjelaskan kenapa satu kanji punya banyak cara baca.

**Tujuan**
- Pengguna bisa membaca semua hiragana & katakana dalam ±2 minggu.
- Pengguna paham fungsi partikel は・が・を・に・で・へ dan konjugasi dasar.
- Pengguna menghafal kosakata & kanji N5 sedikit demi sedikit, sesuai jadwal.

**Ukuran keberhasilan**
| Metrik | Target |
|---|---|
| Akurasi rata-rata tes kana level 1 setelah 7 hari | ≥ 80% |
| Pengguna baru yang menyelesaikan ≥ 1 tes dalam 7 hari | ≥ 50% |
| Review SRS dijawab "Ingat" atau "Mudah" | ≥ 75% |
| Waktu muat halaman materi di browser web mobile/desktop (LCP) | < 2,5 detik |

## 3. Pengguna
| Persona | Kebutuhan |
|---|---|
| **Pemula total** (mahasiswa, penggemar anime) | Urutan belajar jelas, tes singkat yang nyaman dibuka di browser web (desktop maupun HP) |
| **Calon pekerja/magang ke Jepang** | Materi sesuai bab Minna no Nihongo, penjelasan bahasa Indonesia, banyak latihan soal |
| **Otodidak** (sudah bisa kana) | Latihan partikel, hafalan kanji terjadwal |

## 4. Ruang Lingkup
**Termasuk (MVP)**
- Akun: daftar, masuk, keluar.
- Fitur 1–5, dashboard progres, dan riwayat skor.
- **Murni Aplikasi Website Responsif**: UI bahasa Indonesia, mendukung tampilan **website desktop (`1280px+`)** dan **website tampilan mobile di browser HP (`360px+`)**.
- Hosting: **Vercel** (frontend + backend) dan **Railway** (database MySQL).

**Tidak termasuk (MVP)**
- **Aplikasi Native Mobile (Android/iOS/React Native/Flutter)**: Tidak membuat aplikasi native mobile atau APK/IPA; proyek ini murni hanya **Website**.
- Admin panel (konten diisi lewat file seed).
- Level N4 ke atas, pengenalan tulisan tangan, fitur sosial/leaderboard, pembayaran.
- Mode offline, dark mode.
- Login Google dan reset password lewat email (backlog berikutnya).

## 5. Fitur (gambaran besar)
Detail skema database ada di [DATABASE_DESIGN.md](./DATABASE_DESIGN.md), kontrak endpoint ada di [API_DOCUMENTATION.md](./API_DOCUMENTATION.md), dan rincian task beserta acceptance criteria ada di [DEVELOPMENT_PLAN.md](./DEVELOPMENT_PLAN.md).

### 5.0 Akun & Peran Pengguna (*Student* & *1 Akun Admin*)
- Daftar dengan nama tampilan, **username** (`a-z`, `0-9`, `_`, 3–30 karakter), dan password (minimal 8 karakter); masuk; keluar.
- Setiap pengguna yang mendaftar lewat halaman publik otomatis memiliki peran **`student`**.
- **Penyediaan 1 Akun Admin (`admin`):** Sistem menyediakan **1 akun Admin** yang dibuat otomatis secara idempoten melalui script seeding (`db:seed`) menggunakan variabel environment (`ADMIN_USERNAME`, `ADMIN_PASSWORD`, `ADMIN_DISPLAY_NAME` di `.env` lokal/server) — **kredensial admin dilarang di-hardcode di kode atau file SQL/JSON**.
- **Tamu** boleh membaca semua materi (Fitur 1, 3, 5).
- **Wajib login** untuk tes, menyimpan progres, hafalan SRS, dan dashboard.
- **Diterima jika:** pengguna tetap login setelah halaman di-refresh, percobaan login berulang yang mencurigakan dibatasi, dan 1 akun Admin dapat login dengan `role: "admin"` tanpa ada password admin yang tertulis di repository.

### 5.1 Fitur 1: Belajar Hiragana & Katakana
- Tabel huruf dasar (gojūon) dengan tab Hiragana/Katakana.
- Bagian huruf turunan: dakuten (が), handakuten (ぱ), yōon (きゃ), tsu kecil (っ), dan tanda panjang (ー).
- Halaman detail huruf: huruf besar, romaji, tombol suara, pasangan di aksara lain (あ ↔ ア), dan contoh kata.
- Catatan huruf yang mirip (シ/ツ, ソ/ン, ぬ/め).
- **Diterima jika:** semua huruf tampil benar di kedua aksara dan suara berbunyi (atau tombolnya tersembunyi kalau browser tidak mendukung).

### 5.2 Fitur 2: Tes Membaca Kata Gabungan
- Pengguna melihat **kata utuh dalam kana** (mis. さくら) lalu menjawab cara bacanya (*sakura*).
- Pengaturan sesi: **Mode** (Hiragana / Katakana / Campuran), **Level 1–4**, **Jumlah soal** (10/20/30), **Tipe jawaban** (pilihan ganda / ketik / campuran).

| Level | Isi | Contoh |
|---|---|---|
| 1 | Huruf dasar, kata 2–3 huruf | いぬ, さくら, テレビ |
| 2 | + dakuten & handakuten | かぞく, ギター |
| 3 | + yōon & tsu kecil | きっぷ, しゃしん |
| 4 | + vokal panjang & kata panjang | とうきょう, コーヒー |

- Jawaban ketik dinilai dengan toleran (*shi* = *si*, *koohii* = *kōhī*, dst.).
- Setelah tes: skor, durasi, daftar jawaban salah, tombol "Ulangi yang salah", dan hasil tersimpan di riwayat.
- **Diterima jika:** ketiga mode berjalan, kunci jawaban tidak bisa diintip dari browser, dan tes bisa dikerjakan penuh dengan keyboard.

### 5.3 Fitur 3: Tata Bahasa Dasar N5
- Acuan urutan materi: **Minna no Nihongo I, Bab 1–25** (beserta buku terjemahan tata bahasa bahasa Indonesia).
- Setiap bab berisi pola kalimat, penjelasan bahasa Indonesia, contoh kalimat dengan furigana dan terjemahan, serta suara.
- **Diagram kalimat S-O-P vs S-P-O**: setiap contoh bisa dipecah menjadi blok Subjek / Objek / Predikat + partikel, ditampilkan sejajar dengan kalimat Indonesia.
- Fokus materi:
  - **Partikel:** は (wa), が (ga), を (wo), に (ni), で (de), へ (e), termasuk perbandingan yang sering tertukar (は vs が, に vs で).
  - **Verba:** golongan I/II/III, bentuk masu, bentuk te, bentuk kamus, bentuk lampau (sopan ~ました dan biasa ~た).
  - **Kata sifat:** i-keiyōshi & na-keiyōshi (sekarang/lampau × positif/negatif).
- Pilihan tampilan furigana dan romaji (bisa dinyalakan/dimatikan).
- **Diterima jika:** semua 25 bab tersedia dan semua topik fokus di atas tercakup.

> ⚠️ **Hak cipta:** jangan menyalin teks atau contoh kalimat dari buku. Buku hanya dipakai sebagai acuan urutan dan cakupan materi. Semua penjelasan ditulis sendiri.

### 5.4 Fitur 4: Tes Tata Bahasa
- Pilih cakupan: per bab, per topik (partikel / verba / kata sifat), atau campuran.
- 4 tipe soal: **pilih partikel**, **ubah bentuk kata** (ketik romaji yang otomatis berubah jadi hiragana), **susun kalimat** (ketuk potongan kata), dan **pilihan ganda**.
- Setiap soal punya penjelasan setelah dijawab.
- Hasil: skor total, skor per topik, dan rekomendasi bab yang perlu diulang.
- **Diterima jika:** keempat tipe soal berjalan lancar di website (tampilan desktop maupun tampilan browser mobile), dan minimal ada 15 soal per bab.

### 5.5 Fitur 5: Kosakata & Kanji Dasar
- Kosakata per bab (kana, kanji, romaji, arti, suara).
- **Hafalan bertahap (SRS):** pengguna menambahkan satu bab ke hafalan, lalu setiap hari mengulang kartu yang jatuh tempo + kartu baru (default 10 per hari). Penilaian: Lupa / Sulit / Ingat / Mudah.
- **Kanji N5 (±100 kanji)**, dikelompokkan bertahap. Halaman detail berisi arti, jumlah goresan, **onyomi** (bacaan asal Tionghoa, ditulis katakana), **kunyomi** (bacaan asli Jepang, ditulis hiragana), contoh kata, dan **animasi urutan goresan**.
- Halaman penjelasan "Apa itu Onyomi dan Kunyomi?".
- **Diterima jika:** animasi goresan bisa diputar/dijeda/dijalankan per goresan, dan jadwal SRS berjalan benar.

### 5.6 Dashboard & Riwayat
- Ringkasan progres semua fitur, jumlah kartu jatuh tempo hari ini, dan skor terakhir.
- Tabel riwayat skor yang bisa diurutkan dan dipaginasi.

## 6. Teknologi
**Hanya library di tabel ini yang boleh dipasang.** Library lain wajib minta izin dulu.

| Bagian | Library |
|---|---|
| Frontend | React, TypeScript, Vite, React Router, TanStack Query, TanStack Table, react-hook-form, @hookform/resolvers, zod, zustand, Tailwind CSS, shadcn/ui (beserta dependensi bawaannya) |
| Frontend tambahan (disetujui) | wanakana, motion, @fontsource/noto-sans-jp, @fontsource/noto-serif-jp, lucide-react, sonner |
| Backend | Express, TypeScript, mysql2, dotenv, jsonwebtoken, bcrypt, zod |
| Backend tambahan (disetujui) | helmet, cors, express-rate-limit, cookie-parser |
| Dev tools | typescript, tsx, @types/*, ESLint (bawaan template Vite) |
| Testing | Test runner bawaan Node (`node:test` via `tsx --test`), hanya untuk logika murni |
| Runtime | Node.js 24 LTS, MySQL 8.x (template Railway) |

**Sengaja tidak dipakai:** axios (pakai `fetch`), Prettier, Vitest/Jest, pino, Knex/ORM, TanStack Router/Form, dotenv di frontend.

## 7. Arsitektur, Struktur Monorepo & Deployment
```mermaid
flowchart LR
  U["Browser pengguna"] -->|"https://samido.vercel.app"| V["Vercel"]
  subgraph V["Vercel (satu project)"]
    S["Frontend statis (React build)"]
    F["Serverless Function: Express di /api/*"]
  end
  F -->|"mysql2, koneksi publik Railway"| R[("Railway: MySQL 8")]
```

### 7.1 Struktur Monorepo Tingkat Tinggi
Proyek menggunakan arsitektur **Monorepo (`npm workspaces`)** dengan pemisahan batas tanggung jawab (*separation of concerns*) yang tegas:

```text
samido/
├─ api/                  # Entry point Vercel Serverless Function (/api/*)
├─ apps/
│  ├─ web/               # Frontend SPA (Feature-Based Architecture: app/, components/, features/, lib/, stores/)
│  └─ api/               # Backend REST API (Layered Modular Architecture: config/, db/, middleware/, modules/, lib/)
├─ packages/
│  └─ shared/            # Kontrak bersama (@samido/shared): schemas/ (Zod), types/ (DTO), constants/
├─ docs/                 # Dokumentasi produk, desain, database, API, dan rencana kerja
├─ vercel.json           # Konfigurasi routing & region Vercel
└─ package.json          # Workspace orchestrator
```
*(Rincian pohon direktori sampai level file dan aturan batas impor antar-folder ada di [DEVELOPMENT_PLAN.md §3.1](./DEVELOPMENT_PLAN.md)).*

### 7.2 Prinsip Pengembangan Lokal (*Localhost-First*) & Deployment Akhir
- **Database & Server Lokal Terlebih Dahulu (`F2`–`F12`):** Seluruh pembuatan fitur, migrasi, seeding, dan pengujian dikerjakan menggunakan **MySQL 8 di `localhost:3306`**, backend Express di `http://localhost:3000`, dan frontend Vite di `http://localhost:5173` (dengan proxy `/api`).
- **Deployment Cloud di Tahap Terakhir (`F13`):** Setup dan deployment ke **Railway** (database MySQL) serta **Vercel** (frontend statis + Express sebagai Serverless Function) dikerjakan pada **urutan paling akhir (`F13`)** setelah seluruh fitur selesai dan teruji di `localhost`.
- **Arsitektur Production (Saat Tahap `F13`):**
  - **Satu project Vercel** berisi frontend dan backend. Semua request `/api/*` diteruskan ke Express. Karena domainnya sama, cookie login aman dan tidak perlu pengaturan CORS di production.
  - **Railway** hanya untuk database MySQL production. Region Railway dan region Vercel Function harus berdekatan (keduanya Singapura).
  - Desain kode sejak awal tetap *serverless-ready*: pool koneksi database dibuat kecil (`DB_POOL_LIMIT=3`) dan dipakai ulang (singleton), pembatas login (rate limit) disimpan di tabel MySQL, dan migrasi database selalu dijalankan lewat script CLI.

## 8. Prinsip Keamanan & Kredensial
1. **Tidak ada password, secret, atau URL database di repository.** File `.env` selalu di-ignore; yang di-commit hanya `.env.example` berisi nilai palsu.
2. Secret production hanya diisi di **dashboard Vercel** (Environment Variables) dan dibaca dari **dashboard Railway**. Jangan ditulis di `vercel.json`, kode, README, atau chat.
3. Frontend tidak boleh menyimpan secret. Semua variabel berawalan `VITE_` akan terlihat publik.
4. Password disimpan sebagai hash bcrypt. Token login tidak disimpan di `localStorage`.
5. Semua query database memakai placeholder (anti SQL injection).
6. Database production **tidak boleh** dipakai untuk development atau Vercel Preview.
7. Kalau secret sempat ter-commit atau terlihat: **ganti secret-nya dulu**, baru bersihkan riwayat.

## 9. Konten & Lisensi
| Konten | Sumber | Lisensi |
|---|---|---|
| Kana, kata latihan, penjelasan tata bahasa, soal, arti kosakata | Ditulis sendiri | Milik proyek |
| Urutan materi tata bahasa & kosakata | Acuan Minna no Nihongo I (tidak disalin) | – |
| Bacaan & arti kanji | KANJIDIC2 (EDRDG) | CC BY-SA 4.0, wajib atribusi |
| Urutan goresan | KanjiVG | CC BY-SA 3.0, wajib atribusi |
| Suara | Web Speech API (bawaan browser) | – |

Halaman `/atribusi` wajib ada dan ditautkan dari footer.

## 10. Risiko
| Risiko | Mitigasi |
|---|---|
| Pembuatan konten (25 bab, ±800 kosakata) lama | Rilis bertahap per kelompok bab |
| Koneksi database dari serverless lambat/habis | Pool kecil, region berdekatan, koneksi dipakai ulang |
| Rate limit tidak andal di serverless | Disimpan di tabel MySQL |
| Secret bocor lewat commit | `.gitignore` sejak awal + checklist kredensial di setiap tahap |
| Desain terlihat generik ("AI slop") | Aturan di DESIGN.md + persetujuan desain sebelum coding UI |
| Suara Jepang tidak tersedia di sebagian perangkat | Sembunyikan tombol suara bila tidak tersedia |

## 11. Log Keputusan
| # | Keputusan |
|---|---|
| D1 | Fitur 2 "tulisan digabung" = kata utuh dari beberapa kana, termasuk dakuten/yōon, berlevel |
| D2 | Format jawaban tes: pilihan ganda + ketik |
| D3 | Acuan tata bahasa: Minna no Nihongo I Bab 1–25; konten ditulis sendiri |
| D4 | Tamu boleh membaca materi; tes, progres, dan SRS wajib login |
| D5 | TanStack yang dipakai: Query + Table |
| D6 | dotenv hanya di backend; frontend memakai env Vite |
| D7 | Backend memakai TypeScript |
| D8 | Library tambahan sesuai §6; axios, pino, Knex, dan library testing ditolak |
| D9 | Urutan goresan dari KanjiVG; hafalan memakai SRS (SM-2); suara dari Web Speech API |
| D10 | Konten lewat seed, tanpa admin panel |
| D11 | Desain dibuat di Google Stitch oleh senior engineer sebelum coding UI |
| D12 | Hosting: Vercel (frontend + Express sebagai Serverless Function), Railway (MySQL) |
| D13 | Testing logika murni memakai `node:test` (tanpa library) |
| D14 | Node.js 24 LTS, MySQL 8.x dari template Railway |
| D15 | Data kanji dari KANJIDIC2 dengan atribusi |
| D16 | Hanya ESLint, tanpa Prettier |
| D17 | Nama produk: **Samido** |
| D18 | Dokumen dipecah menjadi: `PRD.md` (high level), `DESIGN.md` (panduan visual), `DATABASE_DESIGN.md` (DDL & ERD), `API_DOCUMENTATION.md` (kontrak REST API), dan `DEVELOPMENT_PLAN.md` (arsitektur, rincian task, dependency, & acceptance criteria) |
| D19 | Pengembangan & pengujian seluruh fitur menggunakan database **MySQL di `localhost`** terlebih dahulu; setup & deployment ke **Railway dan Vercel** dikerjakan pada **tahap terakhir (`F13`)** |
| D20 | Proyek murni berupa **Website Responsif** (tampilan website desktop & website tampilan mobile di browser); **tidak membuat aplikasi native mobile** (Android/iOS) |
| D21 | Sistem menyediakan **1 akun Admin (`role = 'admin'`)** yang di-seed secara idempoten dari variabel environment (`ADMIN_USERNAME`, `ADMIN_PASSWORD`, `ADMIN_DISPLAY_NAME`) dengan hash bcrypt (tanpa hardcode kredensial di repo) |
| D22 | Autentikasi (daftar & masuk) menggunakan `username` (`^[a-z0-9_]{3,30}$`, *case-insensitive* otomatis lowercase) menggantikan `email`; migrasi `008_username_auth.sql` & reset 1 akun admin lewat `db:seed` |

## 12. Glosarium
| Istilah | Arti |
|---|---|
| Hiragana / Katakana | Dua aksara fonetik Jepang. Hiragana untuk kata asli & partikel, katakana untuk kata serapan |
| Gojūon | Tabel 46 huruf dasar kana |
| Dakuten / Handakuten | Tanda ゛/ ゜ yang mengubah bunyi (か→が, は→ぱ) |
| Yōon | Gabungan huruf + ya/yu/yo kecil (き+ゃ = きゃ) |
| Sokuon | Tsu kecil (っ) yang menggandakan konsonan (きっぷ = kippu) |
| Romaji | Tulisan Jepang dengan huruf Latin |
| Furigana | Kana kecil di atas kanji sebagai petunjuk baca |
| Partikel | Kata kecil penanda fungsi kata dalam kalimat (は, を, に, ...) |
| Bentuk masu / te / kamus / ta | Bentuk-bentuk konjugasi verba Jepang |
| i-keiyōshi / na-keiyōshi | Dua jenis kata sifat Jepang |
| Onyomi / Kunyomi | Cara baca kanji asal Tionghoa / asli Jepang |
| Okurigana | Kana yang mengikuti kanji (た.べる → 食べる) |
| SRS | *Spaced Repetition System*: mengulang materi dengan jeda yang makin panjang |
| JLPT N5 | Level paling dasar ujian kemampuan bahasa Jepang |

## 13. Riwayat Revisi
| Versi | Tanggal | Perubahan |
|---|---|---|
| 0.1 | 2026-11-23 | Draf awal |
| 0.2 | 2026-11-23 | PRD dibuat high level; detail dipindah ke TECH_SPEC; ROADMAP diganti CHECKLIST granular; hosting Vercel + Railway; nama Samido; D12–D18 |
| 0.3 | 2026-11-23 | Konsolidasi dokumentasi teknis menjadi `DATABASE_DESIGN.md`, `API_DOCUMENTATION.md`, dan `DEVELOPMENT_PLAN.md` (menggantikan `TECH_SPEC.md` & `CHECKLIST.md`) |
| 0.4 | 2026-11-23 | Urutan pengerjaan diubah menjadi *localhost-first* (MySQL `localhost` di awal) dan deployment Railway + Vercel dipindahkan ke tahap terakhir (`F13`) |
| 0.5 | 2026-11-24 | Autentikasi diubah dari `email` menjadi `username` (`^[a-z0-9_]{3,30}$`, D22) dan `ADMIN_EMAIL` diganti menjadi `ADMIN_USERNAME` |
