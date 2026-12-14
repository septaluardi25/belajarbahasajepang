# Issue Backlog: Penyederhanaan UI Web & Mobile, Penyatuan Menu Tes, Fix Overflow Mobile, & Dark Mode

| Item | Nilai |
|---|---|
| Proyek | **Samido (`紙道`)** — Web Belajar Bahasa Jepang (Nol s.d. JLPT N5, 100% Static SPA) |
| Tanggal | 14 Desember 2026 |
| Penyusun | Senior Engineer (Audit UI/UX Mobile & Desktop + Arsitektur Tema) |
| Target Pelaksana | Junior Programmer / Model AI Pelaksana |
| Dokumen Acuan | [PRD.md](./PRD.md) · [DESIGN.md](./DESIGN.md) · [DATABASE_DESIGN.md](./DATABASE_DESIGN.md) · [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) |

---

## 0. Catatan Keputusan & Poin Klarifikasi Sebelum Implementasi

1. **Pengecualian PRD / DESIGN.md (Perlu Catatan D25 di `PRD.md` & pembaruan `DESIGN.md`):**
   - [DESIGN.md §3](./DESIGN.md) sebelumnya menetapkan *"Tidak ada dark mode di MVP"*. Permintaan pengguna menambahkan **Dark Mode** secara eksplisit memperluas desain menjadi **2 mode tema** (*Kertas & Tinta Siang* dan *Sumi & Washi Malam*), **tetap mematuhi aturan Anti-AI-Slop** (0 biru/ungu/neon/gradien/glassmorphism, kontras WCAG AA ≥ 4.5:1).
2. **Klarifikasi Cakupan "Tes Kana & Kosakata" pada Menu Tes Terpadu (`UIX-02`):**
   - Saat ini aplikasi memiliki 2 mesin tes aktif: **Tes Membaca Kana** (`/tes/kana`) dan **Tes Tata Bahasa** (`/tes/tata-bahasa`) — belum ada mesin khusus *Tes Kosakata*.
   - Backlog `UIX-02` di bawah menggabungkan **seluruh menu Tes yang ada (`Tes Kana` & `Tes Tata Bahasa`) ke dalam 1 halaman terpadu `/tes` dengan tab kategori**. *(Bila pengguna juga menginginkan kategori ke-3 **Tes Kosakata**, konfirmasi dulu sebelum mengeksekusi `UIX-02` agar dapat ditambahkan generator soal kosakata dari `vocabulary.json`.)*
3. **Akar Masalah Bug Terpotong / Lebar Berubah di Mobile (`360px`):**
   - Ditemukan **root cause utama di `apps/web/src/app/layouts/AppLayout.tsx` baris 251**: kontainer utama `<div className="flex min-h-screen flex-1 flex-col ...">` **tidak memiliki `min-w-0`**! Di CSS Flexbox, `flex-1` tanpa `min-w-0` memiliki `min-width: auto`, sehingga ketika ada `<table>` lebar di **Tab Verba & Kata Sifat** (`ConjugationOverviewModule.tsx`) atau di **Riwayat Skor** (`QuizHistoryPage.tsx`), seluruh halaman ikut melebar melebihi viewport dan tampak berubah ukuran/terpotong di HP.
4. **Aturan Keamanan CSP untuk Dark Mode:**
   - [vercel.json](../vercel.json) dan [vite.config.ts](../apps/web/vite.config.ts) menerapkan CSP ketat **`script-src 'self'`** (tanpa `'unsafe-inline'`). **DILARANG** menaruh `<script>` inline di `index.html` untuk inisialisasi dark mode; lakukan inisialisasi tema secara sinkron di awal `apps/web/src/main.tsx` sebelum `createRoot(...).render(...)`.

---

## Ringkasan Urutan Pengerjaan Issue

| ID | Judul | Prioritas | Dependensi |
|---|---|---|---|
| **UIX-01** | Bersihkan `HomePage` & Perbarui Navigasi `AppLayout` (Desktop, Mobile 5-Tab, Header) | P0 | — |
| **UIX-02** | Buat Halaman Terpadu `/tes` dengan Tab Kategori (`Tes Kana` & `Tes Tata Bahasa`) | P0 | UIX-01 |
| **UIX-03** | Rampingkan `DashboardPage`: Hapus Card Berlebih, Tambah Menu Tes Terkategori & Embed Riwayat Full-Width | P0 | UIX-01, UIX-02 |
| **UIX-04** | Ekstrak Komponen `QuizHistorySection` Full-Width & Responsif Mobile (Anti-Terpotong) | P0 | UIX-01 |
| **UIX-05** | Fix Bug Overflow & Layout Mobile (`AppLayout` `min-w-0` + Tab `Verba & Kata Sifat`) | P0 | UIX-01 |
| **UIX-06** | Implementasi Dark Mode ("Sumi & Washi Malam") + Toggle Header & Audit Hardcoded Color | P0 | UIX-01 |
| **UIX-07** | Sinkronisasi Dokumen (`PRD.md`, `DESIGN.md`, `README.md`) & Gerbang QA Akhir | P0 | UIX-01 s.d. UIX-06 |

---

## UIX-01 — Bersihkan `HomePage` & Perbarui Navigasi `AppLayout`

### Tujuan
Menghilangkan elemen redundan di Beranda dan Header atas, merapikan navigasi Desktop, serta menata ulang 5 tab Bottom Bar Mobile sesuai permintaan.

### Daftar Pekerjaan
1. **`apps/web/src/features/home/pages/HomePage.tsx`:**
   - **Hapus** blok ringkasan 3 statistik (`46 × 2 Karakter Dasar Kana`, `14 Hari Target Penguasaan Kana`, `0% Slop Fokus Murni Teks` — sekitar baris 125–150).
   - **Hapus** seluruh section **"Membaca Struktur S-O-P, Bukan Sekadar Menghafal (Metode Diagram Sintaksis)"** beserta salah satu garis pembatas `<div className="my-10 h-px w-full bg-hai" />` agar tidak ada garis ganda (sekitar baris 162–258).
   - Perbarui tautan `LEARNING_STAGES`: tahap `02` → `/tes?kategori=kana` dan tahap `04` → `/tes?kategori=tata-bahasa`.
2. **`apps/web/src/app/layouts/AppLayout.tsx`:**
   - **Header Pojok Kanan Atas:** **Hapus** badge indikator `"Tersimpan Lokal"` (sekitar baris 280–286). Sisakan ruang bersih untuk tombol **Toggle Dark Mode** (`UIX-06`) dan tombol `Dasbor`.
   - **Desktop Sidebar (`DESKTOP_NAV_ITEMS`):**
     - Gabungkan 2 item (`Tes Membaca Kana` + `Tes Tata Bahasa`) menjadi **1 item**: `{ label: "Tes & Latihan", to: "/tes", icon: CheckSquare, matchPrefix: "/tes" }`.
     - **Hapus** item `Riwayat Skor` (`/riwayat`) dari sidebar (karena dipindahkan ke dalam Dasbor Progres).
   - **Mobile Bottom Navigation (`MOBILE_BOTTOM_ITEMS` — tepat 5 tab):**
     - **Hapus** tab `Tes`, dan **tambahkan tab `Hafalan`** tepat setelah `Kanji` sehingga urutan final menjadi tepat **5 item**:
       1. `Kana` (`/kana/hiragana`, `matchPrefix: "/kana"`)
       2. `Tata Bahasa` (`/tata-bahasa`, `matchPrefix: "/tata-bahasa"`)
       3. `Kanji` (`/kanji`, `matchPrefix: "/kanji"`)
       4. `Hafalan` (`/hafalan`, `matchPrefix: "/hafalan"`, ikon `Repeat`)
       5. `Dasbor` (`/dasbor`, `matchPrefix: "/dasbor"`)
   - **Topbar Context (`getTopbarContext`):** Tambahkan konteks untuk rute `/tes` (`badge: "試験"`, `title: "Pusat Tes & Latihan N5"`).

### Kriteria Selesai (`UIX-01`)
- [ ] Beranda tidak lagi menampilkan kartu 3-stat (`46 × 2 / 14 Hari / 0% Slop`) maupun section diagram S-O-P.
- [ ] Header pojok kanan atas bersih dari keterangan `"Tersimpan Lokal"`.
- [ ] Sidebar desktop tidak lagi memiliki tab `Riwayat Skor` dan hanya memiliki 1 menu `Tes & Latihan`.
- [ ] Bottom bar mobile menampilkan tepat 5 tab: `Kana · Tata Bahasa · Kanji · Hafalan · Dasbor`.

---

## UIX-02 — Halaman Terpadu `/tes` dengan Tab Kategori

### Tujuan
Menyatukan seluruh pengaturan tes ke dalam satu halaman `/tes` dengan pemilih kategori yang jelas, sekaligus tetap mempertahankan backward-compatibility rute `/tes/kana` dan `/tes/tata-bahasa` (serta rute sesi & hasil tes).

### Daftar Pekerjaan
1. **Buat halaman `apps/web/src/features/home/pages/QuizHubPage.tsx` (atau `apps/web/src/features/quiz-hub/pages/QuizHubPage.tsx`):**
   - Membaca query `?kategori=kana | tata-bahasa` (default `"kana"`), tersinkronisasi lewat `useSearchParams`.
   - Menampilkan header editorial ringkas + bar **Kategori Tes** (`role="tablist"`):
     - Tab 1: **`Tes Membaca Kana`** (Hiragana, Katakana, Campuran · Level 1–4)
     - Tab 2: **`Tes Tata Bahasa N5`** (Per Bab 1–25 / Per Topik · 4 Tipe Soal)
     - *(Opsional bila dikonfirmasi user: Tab 3 `Tes Kosakata N5`.)*
   - Merender komponen form setup masing-masing kategori secara langsung di bawah tab (ekstrak isi form dari `KanaQuizSetupPage.tsx` & `GrammarQuizSetupPage.tsx` menjadi komponen reusable `KanaQuizSetupForm` & `GrammarQuizSetupForm` agar tidak ada duplikasi kode dan tidak ada header ganda).
2. **Daftarkan rute di `apps/web/src/app/router.tsx`:**
   - Tambahkan `<Route path="tes" element={<QuizHubPage />} />`.
   - Arahkan `/tes/kana` → `<QuizHubPage initialCategory="kana" />` (atau `<Navigate to="/tes?kategori=kana" replace />`) dan `/tes/tata-bahasa` → `<QuizHubPage initialCategory="tata-bahasa" />` (pertahankan query `?chapter=` bila datang dari halaman bab tata bahasa!).
   - Pertahankan seluruh rute sesi & hasil yang sudah ada (`/tes/kana/:id`, `/tes/kana/:id/hasil`, `/tes/tata-bahasa/:id`, `/tes/tata-bahasa/:id/hasil`).

### Kriteria Selesai (`UIX-02`)
- [ ] Mengakses `/tes` di web maupun dari Dasbor di HP menampilkan pemilih kategori tes yang langsung bisa dipakai memulai sesi.
- [ ] Link lama `/tes/kana` dan `/tes/tata-bahasa?chapter=5` tetap berfungsi tanpa 404.

---

## UIX-03 — Rampingkan `DashboardPage` (Menu Tes Terkategori & Riwayat Full-Width)

### Tujuan
Menyederhanakan Dasbor Progres sesuai instruksi pengguna: membuang 6 blok yang tidak diperlukan, mempertahankan indikator **Silabus N5 Progress**, memindahkan akses **Menu Tes** (untuk pengguna HP & desktop) ke dalam Dasbor, serta menyematkan **Riwayat Skor full-width (`w-full`)**.

### Daftar Pekerjaan
1. **Hapus 6 elemen berikut di `apps/web/src/features/dashboard/pages/DashboardPage.tsx`:**
   - ❌ Pill **"Batas Kartu Baru"** di header (`dailyNewCards`).
   - ❌ Tombol tautan **"Riwayat Skor"** di header (karena riwayat sekarang langsung tampil di bawah).
   - ❌ Section **"Rekomendasi Langkah Berikutnya"** (`nextAction`).
   - ❌ 3 kartu **"Silabus 01 (Hiragana)"**, **"Silabus 02 (Katakana)"**, dan **"Silabus 03 (Tata Bahasa N5)"**.
   - ❌ Panel **"Pintasan Belajar"** (kolom kanan bawah).
   - ❌ Panel **"Penyimpanan Buku Latihan"** (kolom kanan bawah).
2. **Pertahankan & Tata Ulang Isi `DashboardPage.tsx` menjadi 3 Bagian Bersih:**
   - **Bagian 1 — Header Dasbor + Pill `Silabus N5` Progress:**
     - Pertahankan judul sapaan, ringkasan singkat, dan pill **`Silabus N5 — X% Selesai`** (`overallPct`, dilengkapi progress bar tipis di bawah atau di dalam pill agar progres keseluruhan tetap terbaca jelas).
   - **Bagian 2 — Grid 2 Kolom Seimbang (`grid-cols-1 gap-4 md:grid-cols-2`):**
     - **Kartu Kiri — Pusat Menu Tes (dengan Kategori):** Menggantikan tab `Tes` yang dihapus dari bottom bar HP. Menampilkan pemilih/daftar kategori tes ringkas:
       - Kategori **Tes Membaca Kana** (tautan ke `/tes?kategori=kana`)
       - Kategori **Tes Tata Bahasa N5** (tautan ke `/tes?kategori=tata-bahasa`)
       - Tombol utama **"Buka Pusat Tes"** (`/tes`)
     - **Kartu Kanan — Antrean Hafalan SRS Hari Ini** (kartu Metric 4 yang sudah ada: jumlah kartu jatuh tempo + tombol menuju `/hafalan` / `/kosakata`).
   - **Bagian 3 — Riwayat Skor Full-Width (`w-full`, `#riwayat`):**
     - Hapus grid 12-kolom (`lg:col-span-7` / `lg:col-span-5`) dan tampilkan komponen **`<QuizHistorySection />`** (`UIX-04`) membentang **penuh (`w-full`)** dari kiri ke kanan di bagian bawah Dasbor.

### Kriteria Selesai (`UIX-03`)
- [ ] Seluruh 6 elemen yang diminta dihapus benar-benar hilang dari Dasbor baik di desktop maupun mobile.
- [ ] Pill progres **Silabus N5** tetap tampil akurat.
- [ ] Pengguna HP dapat mengakses semua kategori tes dengan 1 ketukan dari dalam Dasbor.
- [ ] Bagian Riwayat Skor tampil penuh (`w-full`) di dalam Dasbor Progres.

---

## UIX-04 — Komponen `QuizHistorySection` Full-Width & Responsif Mobile (Anti-Terpotong)

### Tujuan
Menyelesaikan masalah lebar halaman Riwayat Skor yang berubah dan terpotong di tampilan mobile (`360px` pada `/riwayat`), sekaligus menjadikan tabel riwayat komponen reusable yang dapat ditampilkan penuh (`w-full`) di dalam Dasbor.

### Daftar Pekerjaan
1. **Buat komponen `apps/web/src/features/dashboard/components/QuizHistorySection.tsx`:**
   - Pindahkan seluruh logika filter jenis (`Semua`, `Tes Kana`, `Tes Tata Bahasa`), urutkan (`Tanggal` / `Skor`), jumlah per halaman (`10 / 20 / 50`), dan pagination dari `QuizHistoryPage.tsx`.
   - Bungkus kontainer dengan `w-full min-w-0`.
   - **Tata Letak Ganda Responsif (Solusi Anti-Terpotong):**
     - **Mobile (`< md`, kelas `md:hidden`):** Render setiap baris riwayat sebagai **kartu vertikal rapi** (`rounded-[6px] border border-hai bg-kinari p-4`) berisi baris atas (Badge Jenis Tes + Tanggal), baris tengah (Cakupan Materi + Durasi), dan baris bawah (Skor `%` + link `Detail →`). **0 scroll horizontal, 0 teks terpotong di lebar `360px`!**
     - **Desktop (`>= md`, kelas `hidden md:block`):** Render tabel `@tanstack/react-table` membentang `w-full` di dalam `overflow-x-auto`.
   - Kontrol filter & select dropdown menggunakan `w-full sm:w-auto` dan `flex-wrap` agar tidak pernah meluap dari kotak di layar `360px`.
2. **Perbarui `apps/web/src/features/dashboard/pages/QuizHistoryPage.tsx` & `router.tsx`:**
   - Jadikan `QuizHistoryPage.tsx` sebagai pembungkus tipis yang merender `<QuizHistorySection />` (atau redirect `/riwayat` ke `/dasbor#riwayat` — disarankan tetap merender `<QuizHistorySection />` di `/riwayat` + link kembali ke `/dasbor` agar URL langsung `https://samido-web.vercel.app/riwayat` tetap menampilkan halaman yang tidak terpotong!).

### Kriteria Selesai (`UIX-04`)
- [ ] Di `360px` mobile, baik `/dasbor` maupun `/riwayat` memiliki `document.documentElement.scrollWidth <= window.innerWidth` (0 horizontal overflow, 0 elemen terpotong).
- [ ] Di desktop `1280px+`, Riwayat Skor di dalam Dasbor tampil penuh (`w-full`) dengan filter, sort, dan pagination berfungsi penuh.

---

## UIX-05 — Fix Bug Overflow & Layout Mobile (`AppLayout` & Tab `Verba & Kata Sifat`)

### Tujuan
Memperbaiki akar masalah halaman yang berubah ukuran dan terpotong pada tampilan HP, khususnya saat membuka **Tab Tata Bahasa → Verba & Kata Sifat** (`GrammarListPage.tsx` & `ConjugationOverviewModule.tsx`).

### Daftar Pekerjaan
1. **Perbaikan Root Cause Global di `apps/web/src/app/layouts/AppLayout.tsx`:**
   - Pada kontainer kolom kanan utama (baris 251), tambahkan **`min-w-0 max-w-full overflow-x-clip`**:
     ```tsx
     <div className="flex min-h-screen min-w-0 flex-1 flex-col pb-16 md:pl-64 md:pb-0">
     ```
   - Pada `<main>` (baris 304), pastikan memiliki **`min-w-0 w-full`** agar tidak ada child tabel/flex yang bisa memaksa lebar dokumen melar melewati viewport.
2. **Perbaikan Tab `Verba & Kata Sifat` di `apps/web/src/features/grammar/components/ConjugationOverviewModule.tsx`:**
   - Ubah padding kartu utama dari `p-6` → `p-4 sm:p-6`.
   - Pada **Peta 3 Golongan Kata Kerja**: pastikan pembungkus judul & rule (`flex-wrap`) memakai `min-w-0`, serta grid 5 bentuk (`grid-cols-2 sm:grid-cols-5`) memakai `break-words` agar teks panjang (`{食|た}べません`) tidak meluap di layar `360px`.
   - Pada **Tabel 4 Kuadran Kata Sifat** (baris 164–202):
     - **Mobile (`< sm`, kelas `sm:hidden`):** Render sebagai **3 kartu vertikal** (1 kartu per jenis kata sifat: Reguler `い`, Pengecualian `いい`, Kata Sifat `な`) dengan grid 2×2 untuk `Sekarang (+)`, `Sekarang (−)`, `Lampau (+)`, `Lampau (−)`. Jauh lebih mudah dibaca di HP dan 100% bebas terpotong!
     - **Tablet/Desktop (`>= sm`, kelas `hidden sm:block overflow-x-auto`):** Pertahankan tabel 5 kolom lengkap dengan `min-w-[560px]`.
3. **Perbaikan `apps/web/src/features/grammar/pages/GrammarListPage.tsx` & `GrammarContentRenderer.tsx`:**
   - Di header `GrammarListPage.tsx` (baris 84–98): ubah progress bar `w-48` → `w-full sm:w-48` dan kontainer pembungkus `w-full lg:w-auto`.
   - Di `role="tablist"` (baris 105–159): ubah `inline-flex` → `flex w-full sm:w-auto flex-wrap gap-1` dan tombol tab `px-3 py-2 text-xs sm:px-4 sm:text-sm` agar tidak terpotong di kanan pada layar `360px`.
   - Di artikel poin tata bahasa (`p-6` → `p-4 sm:p-6`, `min-w-0`), serta di `GrammarContentRenderer.tsx` tambahkan `min-w-0 break-words` pada blok `pattern`, `comparison`, dan `conjugation-table`.

### Kriteria Selesai (`UIX-05`)
- [ ] Membuka `/tata-bahasa` lalu berpindah ke tab **Verba & Kata Sifat** (serta tab **Fokus Partikel**) di lebar `360px` tidak mengubah lebar viewport (`scrollWidth === innerWidth`) dan seluruh teks, furigana, serta tombol terbaca utuh tanpa terpotong.

---

## UIX-06 — Implementasi Dark Mode ("Sumi & Washi Malam")

### Tujuan
Menghadirkan mode gelap editorial yang nyaman untuk mata saat belajar malam hari, konsisten dengan identitas "Kertas & Tinta" (hangat, tanpa biru/ungu/neon/gradien), tersimpan otomatis di `localStorage`, dan 100% aman terhadap CSP `script-src 'self'`.

### Palet Warna Dark Mode (Token `.dark`)
| Token | Light Mode (*Kertas & Tinta*) | Dark Mode (*Sumi & Washi Malam*) | Pemakaian |
|---|---|---|---|
| `--washi` (`--background`) | `#F5F0E6` | `#171411` | Latar halaman gelap hangat (tinta arang) |
| `--kinari` (`--surface`) | `#FBF8F2` | `#211D18` | Kartu, sidebar, topbar, input |
| `--surface-container-low` | `#F8F3E9` | `#1C1814` | Permukaan sekunder rendah |
| `--surface-container` | `#F2EDE3` | `#27221D` | Latar blok ringkas / chip |
| `--surface-container-high` | `#EDE8DE` | `#302A24` | State hover permukaan |
| `--sumi` (`--foreground`) | `#1F1B16` | `#EFE9DD` | Teks utama & tombol primer |
| `--nezumi` (`--muted`) | `#6B635A` | `#A89F93` | Teks sekunder, romaji, furigana |
| `--hai` (`--border`) | `#D9D0C1` | `#3A332B` | Garis pemisah & grid *genkō yōshi* |
| `--shu` (`--accent`) | `#B5432A` | `#D9684E` | Aksen merek, fokus, Subjek `[S]` |
| `--matcha` (`--success`) | `#5E6E3A` | `#8FA85B` | Benar, tuntas, Objek `[O]` |
| `--kincha` (`--highlight`) | `#B07A1E` | `#D69F3E` | Pengecualian, Predikat `[P]` |
| `--beni-cha` (`--destructive`) | `#8E2F25` | `#DC6B5E` | Salah / error |
| `--on-accent` *(token baru)* | `#FBF8F2` | `#171411` *(atau `#FBF8F2` bila `--shu-bg` `#B5432A`)* | Teks kontras tinggi di atas tombol/stempel `bg-shu` & `bg-benicha` (pastikan kontras ≥ 4.5:1!) |

### Daftar Pekerjaan
1. **`apps/web/src/styles/globals.css`:**
   - Ubah deklarasi `@theme` menjadi **`@theme inline`** yang mereferensikan CSS variable (`--color-washi: var(--washi); --color-kinari: var(--kinari); --color-sumi: var(--sumi); ... --color-on-accent: var(--on-accent); --shadow-paper: 2px 2px 0px var(--shadow-ink);`) agar seluruh utility Tailwind (`bg-washi`, `text-sumi`, `border-hai`, `shadow-paper`, dll.) otomatis berubah saat kelas `.dark` aktif di `<html>`.
   - Definisikan nilai default Light pada `:root` dan override seluruh token di blok **`:root.dark`** (termasuk `color-scheme: dark;` dan `--shadow-ink: #0B0907;`).
   - Perbarui `.paper-shadow` agar memakai `var(--shadow-ink)` (bukan hardcoded `#1F1B16`), dan `.hanko-stamp` agar memakai `color: var(--on-accent)`.
2. **`apps/web/src/stores/preference.store.ts`:**
   - Tambahkan state `theme: "light" | "dark"` (default `"light"`) dan aksi `setTheme(theme)` serta `toggleTheme()`.
   - Tambahkan fungsi `merge` pada opsi `persist` agar pengguna lama yang sudah memiliki `samido_ui_preferences` tanpa field `theme` tetap *backward-compatible*.
3. **Sinkronisasi Kelas `.dark` Aman CSP (Tanpa Inline Script!):**
   - Buat utilitas kecil `apps/web/src/lib/theme.ts` dengan fungsi `applyThemeToDocument(theme)` yang:
     - Mengatur `document.documentElement.classList.toggle("dark", theme === "dark")`,
     - Memperbarui `<meta name="theme-color">` (`#171411` untuk dark, `#F5F0E6` untuk light).
   - Panggil `initThemeFromStorage()` secara sinkron di **`apps/web/src/main.tsx`** sebelum `createRoot(...).render(...)` (membaca `samido_ui_preferences` dari `localStorage` dengan `try/catch` aman).
   - Pasang `useEffect` di **`apps/web/src/app/providers.tsx`** yang menyinkronkan `usePreferenceStore((s) => s.theme)` ke `applyThemeToDocument(theme)`.
4. **Tombol Toggle Tema di Header (`apps/web/src/app/layouts/AppLayout.tsx`):**
   - Tambahkan tombol ikon + label ringkas (`Sun` / `Moon` dari `lucide-react`, `aria-label="Ubah mode gelap/terang"`, `min-h-[36px]`) di pojok kanan atas header menggantikan tempat badge `"Tersimpan Lokal"` yang dihapus.
5. **Audit & Ganti Seluruh Warna Hardcoded (Hasil Scan Codebase):**
   - `apps/web/src/app/providers.tsx`: ganti style Sonner toast `#FBF8F2` / `#1F1B16` / `#D9D0C1` → `var(--kinari)` / `var(--sumi)` / `var(--hai)`.
   - `apps/web/src/components/japanese/KanjiStrokeViewer.tsx`: ganti SVG `stroke="#D9D0C1"` → `var(--hai)`, `stroke={isCurrent ? "#B5432A" : "#1F1B16"}` → `isCurrent ? "var(--shu)" : "var(--sumi)"`, `fill="#B5432A"` → `var(--shu)`.
   - `apps/web/src/components/ui/input.tsx`: ganti `focus-visible:bg-white` → `focus-visible:bg-washi`.
   - `apps/web/src/components/ui/button.tsx`, `HomePage.tsx`, `DashboardPage.tsx`, `AppErrorBoundary.tsx`: ganti **`hover:bg-black`** pada tombol `bg-sumi text-washi` → **`hover:opacity-90`** (mencegah tombol gelap berubah hitam dengan teks gelap saat di-hover di Dark Mode!).
   - `AppLayout.tsx` & `NotFoundPage.tsx`: ganti `shadow-[1px_1px_0px_#1F1B16]` → `shadow-[1px_1px_0px_var(--shadow-ink)]` dan pakai `text-on-accent` pada elemen berlatar `bg-shu`.

### Kriteria Selesai (`UIX-06`)
- [ ] Klik toggle tema di header langsung mengubah seluruh halaman (Beranda, Kana, Tata Bahasa, Tes, Kosakata, Kanji + SVG goresan, Hafalan SRS, Dasbor, Toast) ke Dark Mode maupun kembali ke Light Mode tanpa warna putih/hitam nyasar.
- [ ] Pilihan tema bertahan setelah `F5` (tersimpan di `samido_ui_preferences`).
- [ ] Tidak ada pelanggaran CSP di console browser (`npm run preview -w apps/web`).

---

## UIX-07 — Sinkronisasi Dokumentasi & Gerbang QA Akhir

### Daftar Pekerjaan
1. **Perbarui Dokumentasi:**
   - [docs/PRD.md](./PRD.md): tambahkan keputusan **D25** & revisi `0.8` (penyatuan menu Tes `/tes`, perampingan Beranda & Dasbor, 5-tab mobile bottom nav dengan `Hafalan`, Riwayat Skor full-width di Dasbor, serta dukungan Dark Mode *Sumi & Washi Malam*).
   - [docs/DESIGN.md](./DESIGN.md): tambahkan tabel palet Dark Mode (*Sumi & Washi Malam*) di §3 dan perbarui daftar 5 tab mobile di §7.
   - [README.md](../README.md): perbarui deskripsi fitur Dasbor, `/tes`, dan preferensi tema lokal (`samido_ui_preferences`).
2. **Gerbang Verifikasi Akhir (PowerShell 5.1 — gunakan `;`, bukan `&&`):**
   ```powershell
   npm run typecheck; if ($?) { npm run lint }; if ($?) { npm run build }; if ($?) { npm test }; if ($?) { npm audit --omit=dev }
   ```
3. **Checklist Uji Manual Browser (`1280px` Desktop & `360px` Mobile Web — Light & Dark Mode):**
   - [ ] Beranda (`/`): kartu 3-stat & section S-O-P hilang; tampilan rapi di Light & Dark.
   - [ ] Header: tidak ada badge `"Tersimpan Lokal"`, tombol toggle Dark Mode bekerja mulus.
   - [ ] Desktop sidebar: 1 menu `Tes & Latihan` (`/tes`), tanpa `Riwayat Skor`.
   - [ ] Mobile bottom bar (`360px`): tepat 5 tab (`Kana · Tata Bahasa · Kanji · Hafalan · Dasbor`).
   - [ ] `/tes`: berpindah kategori tab lancar dan dapat memulai & menyelesaikan tes.
   - [ ] `/tata-bahasa` → tab **Verba & Kata Sifat** (`360px`): tidak ada overflow horizontal (`scrollWidth <= innerWidth`) dan tidak ada teks terpotong.
   - [ ] `/dasbor` & `/riwayat` (`360px` & `1280px`): hanya pill `Silabus N5`, kartu Menu Tes berkategori, kartu SRS, dan **Riwayat Skor `w-full`** tanpa terpotong.
   - [ ] `/kanji/山` di Dark Mode: goresan SVG KanjiVG terlihat jelas (kontras terang di atas latar gelap).
