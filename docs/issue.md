# Issue Backlog: Hafalan SRS Pindah ke Dasbor, Hapus Label "Pusat Evaluasi N5", Review Kode & Sinkronisasi Docs

| Item | Nilai |
|---|---|
| Proyek | **Samido (`紙道`)**, 100% Static SPA (Nol s.d. JLPT N5) |
| Tanggal | 14 Desember 2026 |
| Basis Kode | `main` @ `6e2efe7` |
| Target Pelaksana | Junior Programmer / Model AI Pelaksana |
| Dokumen Acuan | [PRD.md](./PRD.md) · [DESIGN.md](./DESIGN.md) · [DATABASE_DESIGN.md](./DATABASE_DESIGN.md) · [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) |

---

## 0. Keputusan & Klarifikasi Sebelum Implementasi

1. **"Pusat Evaluasi N5" ada di 2 tempat:**
   - (a) Label kecil kartu **Menu Tes & Latihan** di Dasbor ([DashboardPage.tsx](../apps/web/src/features/dashboard/pages/DashboardPage.tsx), baris ±127).
   - (b) Eyebrow header halaman `/tes` ([QuizHubPage.tsx](../apps/web/src/features/quiz-hub/pages/QuizHubPage.tsx), baris ±70: `Pusat Evaluasi • 試験センター (JLPT N5)`).
   - **Default backlog ini:** hapus **teks label** "Pusat Evaluasi N5" di kedua tempat. **Kartu Menu Tes (3 kategori) tetap ada**, karena itu satu-satunya jalan masuk ke Tes di tampilan HP (tab Tes sudah dihapus di D25).
   - ⚠️ **Konfirmasi ke user dulu** bila maksudnya menghapus **seluruh kartu** Menu Tes. Kalau iya, tes di HP tidak bisa diakses dan perlu jalan masuk pengganti.
2. **Hafalan SRS hanya diakses lewat Dasbor:** rute `/hafalan` **tetap ada** (dibuka dari kartu SRS di Dasbor dan tombol "Hafalan SRS" di halaman Kosakata/Kanji). Yang dihapus hanya **item navigasinya** di sidebar desktop dan bottom bar HP.
3. **Ini menambah keputusan PRD D26** (lihat `HFL-05`). Jangan tambah dependency npm baru ([PRD.md §6](./PRD.md)).

---

## Ringkasan Urutan Pengerjaan

| ID | Judul | Prioritas | Dependensi |
|---|---|---|---|
| **HFL-01** | Hapus item navigasi Hafalan SRS (desktop & HP) | P0 | — |
| **HFL-02** | Perkuat kartu Hafalan SRS di Dasbor & hapus label "Pusat Evaluasi N5" | P0 | HFL-01 |
| **HFL-03** | Perbaikan bug dari review kode | P0 | — |
| **HFL-04** | Unit test tambahan | P1 | HFL-03 |
| **HFL-05** | Sinkronisasi dokumentasi | P0 | HFL-01 s.d. HFL-03 |
| **HFL-06** | Gerbang QA akhir | P0 | Semua |

---

## HFL-01: Hapus Item Navigasi Hafalan SRS

### Pekerjaan
File: [AppLayout.tsx](../apps/web/src/app/layouts/AppLayout.tsx)
1. **`DESKTOP_NAV_ITEMS`:** hapus item `Hafalan SRS` (`/hafalan`).
2. **`MOBILE_BOTTOM_ITEMS`:** hapus item `Hafalan`. Bottom bar menjadi **5 tab**: `Kana · Bahasa · Kanji · Kosakata · Dasbor`.
3. Ubah grid bottom bar `grid-cols-6` → **`grid-cols-5`**, dan kembalikan label ke `text-[11px]` (sekarang ada ruang lebih di 360px).
4. **Highlight aktif:** saat membuka `/hafalan`, tab **Dasbor** harus tetap terlihat aktif (Hafalan sekarang bagian dari Dasbor). Caranya: tambahkan field opsional `extraMatchPrefixes?: string[]` pada `NavItem`, isi `["/hafalan", "/riwayat"]` untuk item Dasbor, lalu perbarui `isItemActive()`.
5. **Topbar `getTopbarContext`:** konteks `/hafalan` dipertahankan.

### Kriteria Selesai
- [ ] Sidebar desktop tidak ada menu `Hafalan SRS`.
- [ ] Bottom bar HP berisi tepat 5 tab dan tidak ada label terpotong di 360px.
- [ ] Membuka `/hafalan` atau `/riwayat` membuat tab **Dasbor** aktif.

---

## HFL-02: Kartu Hafalan di Dasbor & Hapus Label "Pusat Evaluasi N5"

### Pekerjaan
1. **[DashboardPage.tsx](../apps/web/src/features/dashboard/pages/DashboardPage.tsx):**
   - Hapus teks `Pusat Evaluasi N5` di kartu Menu Tes. Judul `Menu Tes & Latihan` + kanji `試験` tetap ada.
   - Kartu **Hafalan SRS Hari Ini** jadi pintu utama ke `/hafalan`:
     - Ganti label menjadi **"Hafalan SRS"** + sub-label `復習`.
     - Tampilkan 3 angka ringkas: **jatuh tempo hari ini** (`srsDueCount`), **total kartu** (`srsTotalCards`), **batas kartu baru/hari** (`usePreferenceStore((s) => s.dailyNewCards)`, hanya teks, bukan kartu terpisah).
     - Tombol utama selalu ada: `Mulai Hafalan` (due > 0) / `Buka Hafalan` (due = 0 tapi ada kartu) / `Tambah Kartu dari Kosakata` (kosong → `/kosakata`).
     - Di HP (`< md`), kartu Hafalan tampil **di atas** kartu Menu Tes (`order-first md:order-none`) karena ini aktivitas harian.
2. **[QuizHubPage.tsx](../apps/web/src/features/quiz-hub/pages/QuizHubPage.tsx):** ubah eyebrow `Pusat Evaluasi • 試験センター (JLPT N5)` menjadi `Tes & Latihan • 試験 (JLPT N5)`.
3. **[SrsReviewPage.tsx](../apps/web/src/features/srs/pages/SrsReviewPage.tsx):** tambahkan breadcrumb `← Kembali ke Dasbor` (`/dasbor`) di atas header, karena tidak ada lagi tab navigasi langsung.

### Kriteria Selesai
- [ ] Teks "Pusat Evaluasi" tidak muncul lagi di seluruh aplikasi (`Select-String -Pattern "Pusat Evaluasi"` → 0 hasil di `apps/web/src`).
- [ ] Dari Dasbor (desktop & HP) user bisa membuka `/hafalan` dengan 1 ketukan, lalu kembali ke Dasbor lewat breadcrumb.

---

## HFL-03: Perbaikan Bug dari Review Kode

| # | Lokasi | Masalah | Perbaikan |
|---|---|---|---|
| B1 | [quiz.schema.ts](../packages/shared/src/schemas/quiz.schema.ts) (`grammarQuizConfigSchema`, `vocabQuizConfigSchema`) + [GrammarQuizSetupPage.tsx](../apps/web/src/features/grammar-test/pages/GrammarQuizSetupPage.tsx) (baris ±320) + [VocabQuizSetupPage.tsx](../apps/web/src/features/vocab-test/pages/VocabQuizSetupPage.tsx) (baris ±267) | `.refine(...)` tanpa `path` → error zod jatuh ke path kosong, **tidak** ke `errors.root`. Akibatnya bila user membatalkan semua bab, tombol "Mulai" tidak bereaksi dan tidak ada pesan error. | Tambahkan `path: ["chapters"]` di opsi `.refine` (grammar), dan untuk vocab gunakan `superRefine` yang menaruh error di `chapters` atau `thematicSlugs` sesuai `scope`. Tampilkan `errors.chapters?.message ?? errors.thematicSlugs?.message`. Verifikasi manual: kosongkan pilihan → pesan merah muncul. |
| B2 | [quiz-engine.ts](../apps/web/src/lib/quiz-engine.ts) `generateVocabularyQuizQuestions` (arah `id_to_jp`) | Beberapa kosakata punya **arti sama** (mis. dua kata berarti "saya"). Distraktor bisa berisi kata Jepang lain yang juga benar → soal ambigu & user disalahkan. | Saat membuat distraktor, buang kandidat yang `meaningId`-nya sama (case-insensitive) dengan soal. Sama juga untuk `jp_to_id`: buang kandidat yang `kana`-nya sama dengan soal. |
| B3 | [main.tsx](../apps/web/src/main.tsx) + [index.html](../apps/web/index.html) | Tema gelap diterapkan **setelah** bundle JS dimuat → **kedip putih (FOUC)** saat reload di Dark Mode. | Buat file statis `apps/web/public/theme-init.js` (isi: baca `samido_ui_preferences` dari localStorage, `try/catch`, tambah kelas `dark` ke `<html>`). Muat di `<head>` `index.html` dengan `<script src="/theme-init.js"></script>` (**bukan inline**, aman untuk CSP `script-src 'self'`). Tambahkan juga `theme-init\\.js` ke regex pengecualian `rewrites` di [vercel.json](../vercel.json). `initThemeFromStorage()` di `main.tsx` tetap dipertahankan sebagai cadangan. |
| B4 | [KanaQuizResultPage.tsx](../apps/web/src/features/kana-test/pages/KanaQuizResultPage.tsx) (±185), [GrammarQuizResultPage.tsx](../apps/web/src/features/grammar-test/pages/GrammarQuizResultPage.tsx) (±191), setup page mode non-embedded | Masih menautkan `/riwayat` dan `/dasbor#riwayat`. React Router **tidak** auto-scroll ke `#hash`, dan `ScrollToTop` sengaja melewati hash, jadi `#riwayat` tidak menggulir ke riwayat. | Ganti tautan ke **`/dasbor#riwayat`**, lalu di `ScrollToTop` ([router.tsx](../apps/web/src/app/router.tsx)) saat `hash` ada: `requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView())`. |
| B5 | [KanaQuizSetupPage.tsx](../apps/web/src/features/kana-test/pages/KanaQuizSetupPage.tsx), [GrammarQuizSetupPage.tsx](../apps/web/src/features/grammar-test/pages/GrammarQuizSetupPage.tsx) | Sejak D25 kedua halaman **hanya** dipakai dalam mode `embedded` lewat `QuizHubPage`. Cabang header non-embedded = kode mati. | Hapus prop `embedded` dan cabang header non-embedded. Pindahkan ke `features/*/components/KanaQuizSetupForm.tsx` & `GrammarQuizSetupForm.tsx` (named export), lalu sesuaikan import di `QuizHubPage.tsx`. **Jangan** mengubah logika form. |
| B6 | [progress-summary.ts](../apps/web/src/lib/progress-summary.ts) | `nextAction` masih dihitung tapi tidak dipakai UI lagi (kartu Rekomendasi dihapus di D25). | **Biarkan** logikanya (masih diuji & tercatat di API_DOCUMENTATION §8.2). Cukup tambahkan catatan di docs bahwa field ini tidak ditampilkan di UI (lihat HFL-05). |

### Kriteria Selesai
- [ ] B1–B5 diperbaiki, B6 didokumentasikan.
- [ ] Tidak ada perubahan perilaku di luar yang disebutkan.

---

## HFL-04: Unit Test Tambahan

File: [quiz-engine.test.ts](../apps/web/src/lib/quiz-engine.test.ts) dan test baru bila perlu.
1. **B1:** `grammarQuizConfigSchema.safeParse({ scope: "chapters", chapters: [], count: 10 })` gagal dengan issue di `path[0] === "chapters"`. Lakukan hal serupa untuk `vocabQuizConfigSchema` (`scope: "thematic"`, `thematicSlugs: []` → path `thematicSlugs`).
2. **B2:** untuk `id_to_jp` di Bab 1–25 (count 20, jalankan 20×), pastikan **tidak ada** opsi distraktor yang arti-nya sama dengan soal.

### Kriteria Selesai
- [ ] `npm test` lulus dengan test baru (total > 25 tes).

---

## HFL-05: Sinkronisasi Dokumentasi

1. **[PRD.md](./PRD.md):** tambah **D26** + revisi `0.9`: "Hafalan SRS diakses dari Dasbor (item navigasi desktop & HP dihapus), bottom bar HP menjadi `Kana · Bahasa · Kanji · Kosakata · Dasbor`, label 'Pusat Evaluasi' dihapus, perbaikan bug validasi form tes, distraktor ambigu Tes Kosakata, dan FOUC dark mode."
2. **[DESIGN.md](./DESIGN.md) §7 Navigasi:** perbarui daftar tab HP menjadi 5 tab baru, dan sebutkan Hafalan & Riwayat Skor dibuka dari Dasbor.
3. **[API_DOCUMENTATION.md](./API_DOCUMENTATION.md)** (banner status + bagian quiz/progress):
   - Tambah `kind: "vocabulary"` + skema `vocabQuizConfigSchema` (`scope`, `chapters`, `thematicSlugs`, `direction`, `count`), rute `/tes/kosakata/:id` & `/tes/kosakata/:id/hasil`.
   - Catat `RecentQuizSummaryDto.kind` sekarang `QuizKind` (3 nilai).
   - Catat `nextAction` (§8.2) masih dihitung tapi tidak ditampilkan di UI sejak D25 (B6).
4. **[DATABASE_DESIGN.md](./DATABASE_DESIGN.md)** banner:
   - `samido_quiz_history_v1`: `kind` kini `kana | grammar | vocabulary`.
   - `samido_ui_preferences`: tambah field `theme` (`light | dark`).
5. **[README.md](../README.md):** perbarui bagian Dasbor (Hafalan SRS dibuka dari Dasbor) dan daftar tab HP.

### Kriteria Selesai
- [ ] Kelima dokumen konsisten dengan kode (`grep "Hafalan"` di DESIGN/README tidak lagi menyebut tab bottom bar).

---

## HFL-06: Gerbang QA Akhir

```powershell
npm run typecheck; if ($?) { npm run lint }; if ($?) { npm run build }; if ($?) { npm test }; if ($?) { npm audit --omit=dev }
```

- [ ] Semua lulus (0 error, 0 warning lint), `npm audit` 0 high/critical.
- [ ] Uji manual `1280px` & `360px`, Light & Dark:
  - [ ] Sidebar & bottom bar tanpa Hafalan; bottom bar 5 tab rapi.
  - [ ] Dasbor → kartu Hafalan → `/hafalan` → review kartu (`Spasi`, `1–4`) → breadcrumb kembali ke Dasbor.
  - [ ] Tab Dasbor aktif saat di `/hafalan` & `/riwayat`.
  - [ ] Teks "Pusat Evaluasi" tidak ada; kartu Menu Tes 3 kategori tetap berfungsi.
  - [ ] Form tes: kosongkan pilihan bab/modul → pesan error tampil (B1).
  - [ ] Reload di Dark Mode tanpa kedip putih; console tanpa error CSP (`npm run preview -w apps/web`) (B3).
  - [ ] Tombol "Lihat Riwayat" di halaman hasil tes menggulir ke bagian Riwayat di Dasbor (B4).
