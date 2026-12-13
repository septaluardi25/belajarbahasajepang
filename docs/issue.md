# Issue Backlog: Tab Pelajaran Tematik & Referensi Harian JLPT N5 (Hari, Bulan, Tanggal, Jam, Warna, dll.)

| Item | Nilai |
|---|---|
| Proyek | **Samido (`紙道`)** — Web Belajar Bahasa Jepang (Nol s.d. JLPT N5, 100% Static SPA) |
| Tanggal | 13 Desember 2026 |
| Penyusun | Senior Engineer (Desain Kurikulum Tematik & Arsitektur Fitur) |
| Target Pelaksana | Junior Programmer / Model AI Pelaksana |
| Dokumen Acuan | [PRD.md](./PRD.md) · [DESIGN.md](./DESIGN.md) · [DATABASE_DESIGN.md](./DATABASE_DESIGN.md) · [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) · [DEVELOPMENT_PLAN.md](./DEVELOPMENT_PLAN.md) |

---

## 0. Rekomendasi Pengelompokan Kurikulum & Keputusan Arsitektur

Agar materi seperti **nama hari, bulan, tanggal, jam, menit, waktu relatif (*minggu ini/minggu depan*), dan warna** tidak menumpuk menjadi daftar panjang yang membingungkan pemula, materi dikelompokkan secara pedagogis ke dalam **5 Kelompok Utama (13 Modul Tematik)** — berurutan dari yang paling sering dipakai setiap hari hingga pendamping inti JLPT N5:

### Peta 5 Kelompok & 13 Modul Pelajaran Tematik yang Direkomendasikan

| # | Kelompok (`group_key`) | Modul (`slug`) | Isi Materi & Fokus Pengajaran |
|---|---|---|---|
| **1** | **Waktu & Kalender** (`waktu_kalender`) | `nama-hari` | Senin–Minggu (`月曜日`–`日曜日`) + `何曜日`, lengkap dengan mnemonik 7 unsur alam (Bulan, Api, Air, Pohon, Emas, Tanah, Matahari). |
| **2** | **Waktu & Kalender** (`waktu_kalender`) | `nama-bulan` | Januari–Desember (`一月`–`十二月`) + `何月`, menyorot 3 pengecualian baca: **`4月 しがつ`**, **`7月 しちがつ`**, **`9月 くがつ`**. |
| **3** | **Waktu & Kalender** (`waktu_kalender`) | `tanggal` | Tanggal 1–31 (`ついたち` s.d. `さんじゅういちにち`) + `何日`, menyorot tanggal 1–10 bacaan asli Jepang + **`14日 じゅうよっか`**, **`20日 はつか`**, **`24日 にじゅうよっか`**. |
| **4** | **Waktu & Kalender** (`waktu_kalender`) | `jam-dan-menit` | Pukul 1–12 (`一時`–`十二時`), `午前/午後`, `～半`, & Menit (`1–10, 15, 20, 30, 45`), menyorot pengecualian jam (**`よじ / しちじ / くじ`**) dan perubahan bunyi menit (**`いっぷん / さんぷん / ろっぷん / はっぷん / じゅっぷん`** vs **`ふん`**). |
| **5** | **Waktu & Kalender** (`waktu_kalender`) | `waktu-relatif` | **Matriks 5 Kolom (2 Lalu · Lalu · Ini · Depan · 2 Depan)** untuk **Hari** (`おととい/きのう/きょう/あした/あさって`), **Minggu** (`せんせんしゅう/せんしゅう/こんしゅう/らいしゅう/さらいしゅう`), **Bulan** (`せんげつ/こんげつ/らいげつ`), **Tahun** (`きょねん/ことし/らいねん`), + bagian hari (`あさ/ひる/よる`) & frekuensi (`まいにち/まいしゅう/まいつき/まいとし`). |
| **6** | **Angka & Satuan** (`angka_satuan`) | `angka-dasar` | `0`–`10`, puluhan (`20–90`), ratusan (`100–900`: sorot **`300 さんびゃく`**, **`600 ろっぴゃく`**, **`800 はっぴゃく`**), ribuan (`1.000–9.000`: sorot **`3.000 さんぜん`**, **`8.000 はっせん`**), dan konsep pengelompokan 4 digit **`万` (10.000)**. |
| **7** | **Angka & Satuan** (`angka_satuan`) | `kata-bantu-bilangan` | 6 *counter* inti JLPT N5: benda umum (`ひとつ`–`とお`), orang (`ひとり/ふたり/よにん`), benda panjang (`～ほん/ぼん/ぽん`), benda tipis (`～まい`), mesin/kendaraan (`～だい`), umur (`いっさい/はたち`), & lantai (`いっかい/さんがい`). |
| **8** | **Warna & Alam** (`warna_alam`) | `warna` | 12+ warna inti yang **dipisah jelas**: 6 warna berkategori Kata Sifat-i (`赤い/青い/白い/黒い/黄色い/茶色い`) vs warna Kata Benda (`緑/ピンク/オレンジ/紫/灰色/金色/銀色` yang memakai **`の`** di depan kata benda, bukan akhiran `-i`). |
| **9** | **Warna & Alam** (`warna_alam`) | `musim-dan-cuaca` | 4 musim Jepang (`春/夏/秋/冬`), cuaca (`晴れ/曇り/雨/雪/風/台風`), & suhu (`暑い/寒い/暖かい/涼しい`). |
| **10** | **Orang & Tubuh** (`orang_tubuh`) | `anggota-keluarga` | **Tabel Perbandingan Keluarga Sendiri (`うち`) vs Keluarga Orang Lain (`そと`)**: `ちち/おとうさん`, `はは/おかあさん`, `あに/おにいさん`, `あね/おねえさん`, `おとうと/おとうとさん`, `いもうと/いもうとさん`, `そふ/おじいさん`, `そぼ/おばあさん`, `しゅじん/ごしゅじん`, `かない/おくさん`. |
| **11** | **Orang & Tubuh** (`orang_tubuh`) | `bagian-tubuh` | 14+ anggota tubuh inti N5 (`あたま`, `かお`, `め`, `みみ`, `はな`, `くち`, `は`, `くび`, `かた`, `て`, `ゆび`, `おなか`, `せなか`, `あし`). |
| **12** | **Arah & Ungkapan** (`arah_ungkapan`) | `arah-dan-posisi` | 4 mata angin (`北/南/東/西`) & 11 kata posisi (`うえ/した/まえ/うしろ/みぎ/ひだり/なか/そと/となり/ちかく/あいだ`) + pola `[A] の [Posisi] に`. |
| **13** | **Arah & Ungkapan** (`arah_ungkapan`) | `sapaan-harian` | 15+ ungkapan sehari-hari wajib (`おはようございます`, `こんにちは`, `こんばんは`, `おやすみなさい`, `ありがとうございます`, `すみません`, `いただきます`, `ごちそうさまでした`, `いってきます/いってらっしゃい`, `ただいま/おかえりなさい`, `はじめまして`, `よろしくお願いします`). |

### Keputusan Penempatan UI & Penyimpanan (Selaras Arsitektur Static SPA)
1. **Penempatan Tab:** Menambahkan sistem **2 Tab** di halaman `/kosakata` (`VocabListPage.tsx`, konsisten dengan pola tab di `/tata-bahasa` `GrammarListPage.tsx`):
   - **Tab 1:** `Per Bab (Bab 1–25)` (tetap seperti sekarang).
   - **Tab 2:** `Pelajaran Tematik` (terbuka juga via `/kosakata?tab=tematik`), lengkap dengan filter 5 Kelompok Utama + kartu 13 modul.
   - Setiap modul membuka halaman detail **`/kosakata/tematik/:slug`** (`ThematicLessonPage.tsx`) agar mudah dipelajari fokus dan bisa dibagikan/di-bookmark.
2. **Data Statis & Persistensi Lokal:**
   - Seluruh 13 modul disimpan dalam 1 file JSON statis ter-minifikasi **`apps/web/public/data/thematic_lessons.json`** (lazy-fetched + cached via TanStack Query `staleTime: Infinity`).
   - Progres modul selesai disimpan otomatis di `localStorage` (`samido_progress_v1`) dan setiap modul tematik **dapat langsung ditambahkan ke antrean Hafalan SRS SM-2** (`samido_srs_v1`) tanpa login!
3. **Batasan Wajib Pelaksana:**
   - **Dilarang menambah library npm baru** di luar [PRD.md §6](./PRD.md).
   - **Patuhi [DESIGN.md](./DESIGN.md) ("Kertas & Tinta"):** hanya gunakan token warna `Washi`, `Kinari`, `Sumi`, `Nezumi`, `Hai`, `Shu`, `Matcha`, `Kincha`, `Beni-cha` (0 biru/ungu/neon/gradien; semua teks Jepang wajib `lang="ja"`).
   - **Murni Website Responsif** (`1280px+` desktop & `360px+` mobile web browser — tabel matriks wajib nyaman di `360px` tanpa *layout break*).
   - **Kompatibilitas mundur `localStorage`:** perubahan pada `progress.store.ts` & `srs.store.ts` tidak boleh merusak data pengguna yang sudah tersimpan di browser sebelumnya.

---

## Ringkasan Urutan Pengerjaan Issue

| ID | Judul | Prioritas | Dependensi |
|---|---|---|---|
| **THM-01** | Skema Zod Tematik di `@samido/shared` & Ekstensi Sumber SRS | P0 | — |
| **THM-02** | Susun Dataset Statis `apps/web/public/data/thematic_lessons.json` (5 Kelompok, 13 Modul) | P0 | THM-01 |
| **THM-03** | Loader Statis, Adapter Query, & Integrasi Progres + SRS Lokal | P0 | THM-01, THM-02 |
| **THM-04** | UI Tab "Pelajaran Tematik" di `/kosakata` & Halaman Detail `/kosakata/tematik/:slug` | P0 | THM-03 |
| **THM-05** | Pintasan Navigasi di `AppLayout`, `DashboardPage`, & `HomePage` | P1 | THM-04 |
| **THM-06** | Unit Test Integritas Materi Tematik, Kompatibilitas Store & QA Akhir | P0 | THM-01 s.d. THM-05 |

---

## THM-01 — Skema Zod Tematik di `@samido/shared` & Ekstensi Sumber SRS

### Tujuan
Menetapkan kontrak data tunggal (*Single Source of Truth*) untuk pelajaran tematik dan memperluas tipe SRS agar kartu tematik dapat dihafal lewat algoritma SM-2.

### Daftar Pekerjaan
1. **`packages/shared/src/constants/index.ts`:**
   - Tambahkan konstanta `THEMATIC_GROUPS`:
     ```ts
     export const THEMATIC_GROUPS = [
       "waktu_kalender",
       "angka_satuan",
       "warna_alam",
       "orang_tubuh",
       "arah_ungkapan",
     ] as const;
     export type ThematicGroup = (typeof THEMATIC_GROUPS)[number];
     ```
2. **Buat `packages/shared/src/schemas/thematic.schema.ts`:**
   - Definisikan `thematicItemSeedSchema`:
     - `id`: string stabil unik (mis. `"hari-01"`, `"waktu-minggu-03"`),
     - `kana`: string (wajib, teks hiragana/katakana),
     - `kanji`: `string | null`,
     - `romaji`: string,
     - `meaning_id`: string,
     - `sub_group`: `string | null` (untuk mengelompokkan bagian di dalam modul, mis. `"Minggu"`, `"Tanggal 1–10"`, `"Warna Kata Sifat-i"`, `"Keluarga Sendiri vs Orang Lain"`),
     - `pair_polite`: `string | null` (opsional, untuk tampilan tabel pasangan seperti *Keluarga Sendiri vs Orang Lain* atau *Bentuk Kata Benda vs KS-i*),
     - `note_id`: `string | null` (catatan singkat bacaan/pemakaian),
     - `is_exception`: `boolean` (default `false` — menandai bacaan pengecualian agar disorot visual).
   - Definisikan `thematicLessonSeedSchema`:
     - `slug`: `^[a-z0-9-]+$`,
     - `group_key`: `z.enum(THEMATIC_GROUPS)`,
     - `title`: string,
     - `jp_title`: string (judul Jepang singkat, mis. `"曜日"`, `"色"`, `"時間"`),
     - `summary`: string (ringkasan 1–2 kalimat),
     - `layout`: `z.enum(["list", "matrix", "pair-table"])` (menentukan tata letak tampilan paling mudah dibaca untuk modul tersebut),
     - `tip_md`: string (penjelasan kaidah/tips hafalan khusus modul ini dalam Bahasa Indonesia),
     - `grammar_ref_chapter`: `z.number().int().min(1).max(25).nullable()`,
     - `sort_order`: positive int,
     - `items`: `z.array(thematicItemSeedSchema).min(4)`.
   - Ekspor `thematicLessonSeedListSchema` (`.min(13)`) beserta tipe DTO (`ThematicLessonSummaryDto`, `ThematicLessonDetailData`, `ThematicItemDto`).
   - Ekspor ulang dari `packages/shared/src/index.ts`.
3. **Perluas Sumber SRS di `packages/shared/src/schemas/vocab-kanji-srs.schema.ts`:**
   - Tambahkan `"thematic"` pada `SRS_DECK_SOURCES` (`["lesson", "kanji_group", "thematic"]`) dan `SrsDueCardDto.itemType` (`"vocab" | "kanji" | "thematic"`).
   - Perbarui validasi `.refine(...)` pada `addSrsDeckSchema` agar `source === "thematic"` menerima `ref` berupa `slug` valid (`^[a-z0-9-]+$`).

### Kriteria Selesai (`THM-01`)
- [ ] `npm run typecheck -w packages/shared` dan `npm run lint -w packages/shared` lulus tanpa error.

---

## THM-02 — Susun Dataset Statis `apps/web/public/data/thematic_lessons.json`

### Tujuan
Menyediakan konten orisinal, akurat, dan terstruktur rapi untuk seluruh **13 modul tematik** dalam **5 kelompok** sesuai peta §0.

### Daftar Pekerjaan
1. Buat `apps/web/public/data/thematic_lessons.json` (format ter-minifikasi) yang mencakup seluruh **13 modul**:
   - **Kelompok `waktu_kalender` (5 modul):**
     1. `nama-hari` (`layout: "list"`, 8 entri: Senin–Minggu + `何曜日`, `grammar_ref_chapter: 4`).
     2. `nama-bulan` (`layout: "list"`, 13 entri: Jan–Des + `何月`, tandai `is_exception: true` pada `4月 しがつ`, `7月 しちがつ`, `9月 くがつ`, `grammar_ref_chapter: 5`).
     3. `tanggal` (`layout: "list"`, 32 entri: tgl 1–31 + `何日`, bagi `sub_group`: `"Tanggal 1–10 (Bacaan Khusus)"`, `"Tanggal 11–20"`, `"Tanggal 21–31"`, tandai `is_exception: true` pada tgl 1–10, 14, 20, 24, `grammar_ref_chapter: 5`).
     4. `jam-dan-menit` (`layout: "list"`, ≥ 26 entri: jam 1–12 + `午前/午後/半/何時`, menit 1–10, 15, 20, 30, 45 + `何分`, tandai `is_exception: true` pada `よじ`, `しちじ`, `くじ`, `いっぷん`, `さんぷん`, `よんぷん`, `ろっぷん`, `はっぷん`, `じゅっぷん`, `grammar_ref_chapter: 4`).
     5. `waktu-relatif` (`layout: "matrix"`, ≥ 26 entri, bagi `sub_group`: `"Hari (Kemarin – Besok)"`, `"Minggu (Minggu Lalu – Minggu Depan)"`, `"Bulan (Bulan Lalu – Bulan Depan)"`, `"Tahun (Tahun Lalu – Tahun Depan)"`, `"Bagian Hari & Rutinitas"`, `grammar_ref_chapter: 5`).
   - **Kelompok `angka_satuan` (2 modul):**
     6. `angka-dasar` (`layout: "list"`, ≥ 28 entri: 0–10, 20–90, 100–900, 1.000–9.000, `10.000 一万`, `100.000 十万`; sorot `300/600/800` & `3.000/8.000`).
     7. `kata-bantu-bilangan` (`layout: "list"`, ≥ 24 entri: `～つ`, `～人`, `～本`, `～枚`, `～台`, `～歳`, `～階`, `grammar_ref_chapter: 11`).
   - **Kelompok `warna_alam` (2 modul):**
     8. `warna` (`layout: "pair-table"`, ≥ 13 entri: bagi jelas `sub_group` `"Warna dengan Bentuk Kata Sifat-i (い)"` vs `"Warna Kata Benda (Pakai の)"`, tandai `is_exception: true` pada warna non-`i` seperti `緑 みどり` sebagai pengingat agar tidak dijadikan `みどりい`, `grammar_ref_chapter: 8`).
     9. `musim-dan-cuaca` (`layout: "list"`, ≥ 14 entri: 4 musim + cuaca & suhu inti N5).
   - **Kelompok `orang_tubuh` (2 modul):**
     10. `anggota-keluarga` (`layout: "pair-table"`, ≥ 11 entri pasangan `Keluarga Sendiri (うち)` vs `Keluarga Orang Lain (そと)` via `pair_polite`, mis. `ちち (父)` ↔ `おとうさん (お父さん)`).
     11. `bagian-tubuh` (`layout: "list"`, ≥ 14 entri anggota tubuh inti N5).
   - **Kelompok `arah_ungkapan` (2 modul):**
     12. `arah-dan-posisi` (`layout: "list"`, 15 entri: 4 mata angin + 11 kata posisi, `grammar_ref_chapter: 10`).
     13. `sapaan-harian` (`layout: "list"`, ≥ 15 entri sapaan & ungkapan sopan harian lengkap dengan pasangan respons seperti `いってきます` ↔ `いってらっしゃい`, `ただいま` ↔ `おかえりなさい`).
2. Pastikan setiap modul memiliki `tip_md` yang kaya, ringkas, dan benar-benar membantu pemula Indonesia menghafal pola & pengecualiannya (0 teks salinan buku cetak).

### Kriteria Selesai (`THM-02`)
- [ ] `apps/web/public/data/thematic_lessons.json` valid 100% terhadap `thematicLessonSeedListSchema` (`13` modul, `≥ 220` entri total, 0 ID duplikat).

---

## THM-03 — Loader Statis, Adapter Query, & Integrasi Progres + SRS Lokal

### Tujuan
Menghubungkan dataset `thematic_lessons.json` ke TanStack Query, penyimpanan progres lokal (`useProgressStore`), dan mesin Hafalan SRS SM-2 (`useSrsStore`).

### Daftar Pekerjaan
1. **`apps/web/src/lib/static-data.ts` & `apps/web/src/lib/query-keys.ts`:**
   - Tambahkan `loadThematicLessonsData()` (mengambil `/data/thematic_lessons.json` dengan cache Promise in-memory).
   - Tambahkan `queryKeys.thematic` (`all`, `list(group?)`, `detail(slug)`).
2. **`apps/web/src/stores/progress.store.ts`:**
   - Tambahkan state `completedThematicSlugs: string[]` (default `[]`) dan aksi `toggleThematicLesson(slug: string, completed: boolean)`.
   - Pastikan **backward-compatible** saat membaca `samido_progress_v1` lama yang belum memiliki field `completedThematicSlugs` (gunakan `completedThematicSlugs ?? []` atau `merge` pada opsi `persist`).
3. **`apps/web/src/stores/srs.store.ts`:**
   - Perluas `LocalSrsItemType` menjadi `"vocab" | "kanji" | "thematic"`.
4. **`apps/web/src/features/srs/api/vocab-kanji-srs.api.ts`:**
   - Tambahkan hooks:
     - `useThematicLessons(group?: ThematicGroup)`: kembalikan daftar ringkasan 13 modul beserta `isCompleted`, `itemCount`, dan `inSrsDeck`.
     - `useThematicLessonDetail(slug: string)`: kembalikan detail 1 modul tematik beserta `isCompleted` dan `inSrsDeck`.
     - `useToggleThematicLesson(slug: string)`: panggil `useProgressStore.getState().toggleThematicLesson(slug, completed)`.
   - Perluas `useAddSrsDeck()` untuk menangani `source === "thematic"` (menambahkan semua item modul dengan kunci stabil `thematic:${slug}:${item.id}` secara idempoten).
   - Perluas `useSrsDue()` untuk merender kartu `itemType === "thematic"` (`front.primary`: `kanji ?? kana`, `front.secondary`: `kanji ? kana : lesson.title`, `back.meaningId`, `back.romaji`, `back.detail`: `lesson.title + note_id`).
   - Pastikan badge di `SrsReviewPage.tsx` menampilkan `"Tematik"` (bukan `"Kosakata"`) bila `currentCard.itemType === "thematic"`.

### Kriteria Selesai (`THM-03`)
- [ ] Menandai modul tematik selesai dan menambah modul tematik ke SRS tersimpan utuh di `localStorage` setelah `F5`.
- [ ] Kartu tematik muncul dan dapat direview mulus di `/hafalan` (tombol `Spasi` & `1–4`), serta audio pelafalan berbunyi dengan bacaan kana yang benar.

---

## THM-04 — UI Tab "Pelajaran Tematik" di `/kosakata` & Halaman Detail `/kosakata/tematik/:slug`

### Tujuan
Menyajikan antarmuka tab yang bersih, terkelompok, dan nyaman dipelajari di desktop (`1280px+`) maupun mobile (`360px+`) sesuai gaya **"Kertas & Tinta"**.

### Daftar Pekerjaan
1. **Refactor `apps/web/src/features/vocabulary/pages/VocabListPage.tsx`:**
   - Tambahkan kontrol **2 Tab** (`role="tablist"`, selaras dengan `GrammarListPage.tsx`) yang tersinkronisasi dengan URL query (`?tab=tematik` atau default `bab`):
     - Tab 1: **`Per Bab (1–25)`** — daftar 25 bab kosakata *Minna no Nihongo I* yang sudah ada.
     - Tab 2: **`Pelajaran Tematik (13 Modul)`** — menampilkan:
       - Bar filter pil **5 Kelompok Utama** (`Semua`, `Waktu & Kalender`, `Angka & Satuan`, `Warna & Alam`, `Orang & Tubuh`, `Arah & Ungkapan`),
       - Indikator progres modul selesai (`X / 13 Modul Selesai`),
       - Grid kartu modul tematik dengan lencana kanji (`jp_title`, `lang="ja"`), judul, ringkasan singkat, jumlah entri, badge `Selesai` (jika tuntas), dan tautan ke `/kosakata/tematik/:slug`.
2. **Buat `apps/web/src/features/vocabulary/pages/ThematicLessonPage.tsx`:**
   - Breadcrumb kembali ke `/kosakata?tab=tematik` + tombol toggle **Tampilkan/Sembunyikan Romaji** (terhubung ke `usePreferenceStore`).
   - Header modul: badge kelompok, judul + judul Jepang (`lang="ja"`), tombol **"Tandai Modul Selesai"**, tombol **"Tambahkan ke Hafalan SRS"** (berubah menjadi `"Sudah di Deck SRS"` bila sudah masuk), dan tautan ke Bab Tata Bahasa terkait jika `grammar_ref_chapter !== null`.
   - **Kotak Panduan & Tips Hafalan (`tip_md`):** menggunakan gaya blok editorial `bg-washi border-l-4 border-shu` (memakai `<FuriganaText>` / inline markdown agar rapi).
   - **3 Mode Tampilan Isi Modul (otomatis sesuai `layout`):**
     - `list`: dikelompokkan per `sub_group` (jika ada), menampilkan Kanji + Kana (`lang="ja"`), Romaji (mengikuti toggle), Arti Indonesia, catatan `note_id`, badge **`Pengecualian`** (`variant="kincha"`) bila `is_exception === true`, dan tombol `AudioButton` (`text={item.kana}`).
     - `matrix` (khusus `waktu-relatif`): menampilkan setiap baris (`Hari`, `Minggu`, `Bulan`, `Tahun`) secara horizontal/grid yang membandingkan **Lampau → Sekarang → Depan** (dengan highlight lembut `border-shu` pada kolom *"Sekarang"* seperti `きょう`, `こんしゅう`, `こんげつ`, `ことし`) dan tetap rapi bertumpuk di layar mobile `360px`.
     - `pair-table` (khusus `anggota-keluarga` & `warna`): menampilkan tabel 2 kolom berdampingan (`Keluarga Sendiri` vs `Keluarga Orang Lain`, atau `Warna KS-i` vs `Bentuk Kata Benda / Pemakaian`) lengkap dengan tombol audio di tiap entri.
   - Footer navigasi **Modul Sebelumnya** ↔ **Modul Berikutnya** agar siswa dapat belajar berurutan.
3. **Daftarkan Rute di `apps/web/src/app/router.tsx`:**
   - Tambahkan lazy route `<Route path="kosakata/tematik/:slug" element={<ThematicLessonPage />} />` **sebelum** `<Route path="kosakata/:bab" ... />` agar rute spesifik selalu tertangkap lebih dulu!

### Kriteria Selesai (`THM-04`)
- [ ] Membuka `/kosakata` menampilkan 2 tab bersih; `/kosakata?tab=tematik` langsung membuka tab Pelajaran Tematik.
- [ ] Seluruh 13 modul dapat dibuka di `/kosakata/tematik/:slug`, tombol audio berjalan, badge `Pengecualian` terlihat jelas, dan tidak ada overflow horizontal pada lebar layar `360px`.

---

## THM-05 — Pintasan Navigasi di `AppLayout`, `DashboardPage`, & `HomePage`

### Tujuan
Memastikan pengguna dapat menemukan pelajaran tematik dalam 1 klik dari navigasi utama maupun Dasbor.

### Daftar Pekerjaan
1. **`apps/web/src/app/layouts/AppLayout.tsx`:**
   - Tambahkan konteks topbar khusus untuk `/kosakata/tematik/*` (`badge: "主題"`, `title: "Pelajaran Tematik & Referensi Harian N5"`).
   - Perbarui label menu sidebar desktop `/kosakata` menjadi **`Kosakata & Tematik N5`** (atau tambahkan sub-pintasan langsung ke `/kosakata?tab=tematik` tanpa merusak struktur 5-tab mobile bottom bar).
2. **`apps/web/src/features/dashboard/pages/DashboardPage.tsx`:**
   - Tambahkan 1 baris pintasan cepat di panel **"Pintasan Belajar"** menuju `/kosakata?tab=tematik` dengan label **`Pelajaran Tematik (Hari, Bulan, Jam, Warna)`**.

### Kriteria Selesai (`THM-05`)
- [ ] Topbar menampilkan judul kontekstual saat membuka `/kosakata/tematik/:slug`.
- [ ] Pintasan di `/dasbor` langsung membuka tab Pelajaran Tematik di `/kosakata?tab=tematik`.

---

## THM-06 — Unit Test Integritas Materi Tematik, Kompatibilitas Store & QA Akhir

### Tujuan
Mengunci kualitas data 13 modul tematik dan integrasi store secara otomatis lewat `npm test`.

### Daftar Pekerjaan
1. **Perluas `apps/web/src/lib/content-integrity.test.ts`:**
   - Validasi `apps/web/public/data/thematic_lessons.json` terhadap `thematicLessonSeedListSchema`.
   - Pastikan:
     - Terdapat tepat **13 modul** yang mencakup seluruh **5 `THEMATIC_GROUPS`**.
     - Seluruh `slug` unik dan seluruh `item.id` unik global.
     - Modul wajib (`nama-hari`, `nama-bulan`, `tanggal`, `jam-dan-menit`, `waktu-relatif`, `warna`) hadir dengan jumlah entri minimum yang sesuai (`nama-hari` ≥ 8, `nama-bulan` ≥ 13, `tanggal` ≥ 31, `jam-dan-menit` ≥ 24, `waktu-relatif` ≥ 24, `warna` ≥ 12).
     - Bacaan pengecualian kunci (`しがつ`, `くがつ`, `よっか`, `はつか`, `よじ`, `いっぷん`, `さんびゃく`) ditandai `is_exception === true`.
2. **Uji Kompatibilitas Store & Build Produksi:**
   - Pastikan `apps/web/dist/data/thematic_lessons.json` ter-copy ke hasil build produksi (`7` file JSON di `apps/web/dist/data/`).

### Gerbang Verifikasi Akhir (Wajib Lulus Semua)
Jalankan berurutan di PowerShell 5.1 (gunakan `;`, bukan `&&`):

```powershell
npm run typecheck; if ($?) { npm run lint }; if ($?) { npm run build }; if ($?) { npm test }; if ($?) { npm audit --omit=dev }
```

- [ ] `npm run typecheck`, `npm run lint`, `npm run build`, dan `npm test` lulus **100% (0 error, 0 warning)**.
- [ ] `npm audit --omit=dev` melaporkan **0** kerentanan *high* atau *critical*.
- [ ] Uji manual di browser (`1280px` & `360px`): buka `/kosakata?tab=tematik`, filter ke-5 kelompok, buka modul `nama-hari`, `tanggal`, `jam-dan-menit`, `waktu-relatif`, `warna`, `anggota-keluarga`, tandai selesai + tambahkan ke SRS, lalu cek kartu muncul di `/hafalan` dan tetap tersimpan setelah `F5`.
