# Design Brief Samido: "Kertas & Tinta" (untuk Google Stitch)

Acuan: [PRD.md](./PRD.md) · [DEVELOPMENT_PLAN.md](./DEVELOPMENT_PLAN.md) (tahap F1).
Project Google Stitch yang terhubung: **`projects/9514591660006722864`** (*Design System Implementation*).
Manifest lengkap **24 layar Website (12 Website Desktop + 12 Website Tampilan Mobile)** & hasil audit Anti-AI-Slop tersimpan di [docs/design/README.md](./design/README.md) dan [docs/design/stitch-manifest.json](./design/stitch-manifest.json) sebagai acuan wajib saat coding UI (tahap F4 dan seterusnya). *(Catatan: seluruh layar adalah untuk aplikasi Website responsif di browser, bukan aplikasi native mobile).*

## 1. Arah Visual
Modern dan editorial, terinspirasi **buku latihan menulis Jepang** (*renshū-chō*) dan kertas naskah **genkō yōshi**: kertas krem hangat, tinta hitam pekat, aksen merah stempel (*hanko*). Kesannya tenang, fokus, dan "buku belajar yang dirancang dengan baik", bukan aplikasi startup generik.

Kata kunci: *tenang, tegas, tipografis, bertekstur kertas, banyak ruang kosong, garis tipis.*

## 2. Aturan Anti-"AI Slop" (wajib)
**Dilarang**
- Warna biru, ungu, indigo, cyan, atau neon dalam bentuk apa pun (termasuk tautan & fokus).
- Gradien, glassmorphism, glow, blur latar, bayangan tebal berlapis.
- Hero terpusat generik ("Kuasai Bahasa Jepang dengan AI!") + dua tombol + tiga kartu fitur berikon.
- Ilustrasi blob 3D, maskot generik, emoji sebagai ikon.
- Klise berlebihan: sakura berjatuhan, torii, Gunung Fuji, ombak Hokusai sebagai dekorasi.
- Sudut sangat membulat (≥ 16px) di semua elemen, kartu bertumpuk di dalam kartu.
- Teks pemanis kosong ("Mulai perjalananmu yang luar biasa"). Copy harus konkret: "46 huruf hiragana · ±2 minggu".

**Wajib**
- Hierarki dibangun dari **tipografi dan ruang kosong**, bukan dari warna.
- Garis tipis 1px sebagai pemisah; layout asimetris ala editorial.
- Karakter Jepang menjadi "pahlawan visual": besar, berwibawa, di atas grid latihan.

## 3. Palet Warna
| Token | Nama | Hex | Pemakaian |
|---|---|---|---|
| `--background` | Washi | `#F5F0E6` | Latar halaman |
| `--surface` | Kinari | `#FBF8F2` | Kartu, panel, input |
| `--foreground` | Sumi | `#1F1B16` | Teks utama, **tombol primer** (latar hitam, teks Washi) |
| `--muted` | Nezumi | `#6B635A` | Teks sekunder, romaji, keterangan |
| `--border` | Hai | `#D9D0C1` | Garis, grid genkō yōshi |
| `--accent` | Shu | `#B5432A` | Aksen merek, stempel, cincin fokus, penanda Subjek di diagram |
| `--success` | Matcha | `#5E6E3A` | Jawaban benar, penanda Objek di diagram |
| `--highlight` | Kincha | `#B07A1E` | Sorotan, penanda Predikat di diagram (**hanya untuk latar/garis, bukan teks kecil**) |
| `--destructive` | Beni-cha | `#8E2F25` | Error, jawaban salah (selalu disertai ikon + teks) |

Kontras Shu & Matcha terhadap Washi ≈ 4.8:1 (lolos AA).

### 3.1 Palet Dark Mode — "Sumi & Washi Malam" (Keputusan PRD D25)
Seluruh warna gelap tetap mematuhi aturan Anti-AI-Slop (hangat, tanpa biru/ungu/neon/gradien) dan diaktifkan lewat kelas `.dark` pada `<html>`:
| Token | Hex (Dark) | Pemakaian |
|---|---|---|
| `--washi` (`--background`) | `#171411` | Latar halaman gelap hangat (tinta arang) |
| `--kinari` (`--surface`) | `#211D18` | Kartu, sidebar, topbar, input |
| `--sumi` (`--foreground`) | `#EFE9DD` | Teks utama, tombol primer |
| `--nezumi` (`--muted`) | `#A89F93` | Teks sekunder, romaji, furigana |
| `--hai` (`--border`) | `#3A332B` | Garis pemisah & grid *genkō yōshi* |
| `--shu` (`--accent`) | `#D9684E` | Aksen merek, fokus, penanda Subjek `[S]` |
| `--matcha` (`--success`) | `#8FA85B` | Benar, tuntas, penanda Objek `[O]` |
| `--kincha` (`--highlight`) | `#D69F3E` | Sorotan pengecualian, penanda Predikat `[P]` |
| `--beni-cha` (`--destructive`) | `#DC6B5E` | Error / jawaban salah |
| `--on-accent` | `#171411` | Teks kontras tinggi di atas elemen berlatar `bg-shu` |

## 4. Tipografi
| Peran | Font | Catatan |
|---|---|---|
| Karakter tampilan (kana/kanji besar, judul bab) | **Noto Serif JP** 500–700 | Kesan kuas/cetak buku |
| UI & teks isi (Latin + Jepang) | **Noto Sans JP** 400/500/700 | Satu keluarga font untuk konsistensi |
| Angka skor | Noto Sans JP, `tabular-nums` | |

Skala (px): 12 · 14 · 16 (isi) · 20 · 24 · 32 · 48 · **96–160** (karakter latihan). Line-height isi 1.7 (teks Jepang butuh ruang). Furigana: 50% ukuran induk, warna Nezumi.

## 5. Bentuk, Ruang & Elevasi
- Radius: **4px** (tombol, input), **6px** (kartu). Chip/tag 2px.
- Spacing kelipatan 4; kontainer isi maks. 1120px; kolom baca maks. 680px.
- Elevasi: tanpa bayangan blur. Kartu memakai border 1px Hai. Elemen yang diangkat memakai bayangan "kertas" keras `2px 2px 0 #1F1B16` (dipakai hemat, mis. kartu flash aktif).
- Fokus: cincin 2px Shu dengan offset 2px.

## 6. Motif Khas
- **Grid genkō yōshi**: kotak latihan dengan garis bantu silang putus-putus di tengah. Dipakai untuk kana/kanji besar, animasi goresan, dan kartu flash.
- **Stempel hanko**: lingkaran/kotak merah Shu bertuliskan 正 (benar) yang "dicap" dengan animasi singkat saat jawaban benar. Jawaban salah ditandai coretan tinta, tanpa getar/merah menyala.
- **Penomoran bab** gaya buku: `第 3 課`, angka besar serif di margin kiri.
- **Diagram kalimat**: blok berlabel S / O / P dengan garis bawah tebal berwarna Shu/Matcha/Kincha **dan** label huruf, ditampilkan di atas baris terjemahan Indonesia (S / P / O) dengan garis penghubung tipis.

## 7. Komponen & Perilaku
| Komponen | Spesifikasi |
|---|---|
| Tombol primer | Latar Sumi, teks Washi, radius 4px, tinggi 44px (target sentuh) |
| Tombol sekunder | Border 1px Sumi, latar transparan |
| Tombol teks/tautan | Sumi dengan garis bawah 1px Shu, bukan biru |
| Pilihan jawaban | Baris penuh, border Hai, nomor `1–4` di kiri; terpilih → border Sumi 2px |
| Progress tes | Batang tipis 2px di atas, Sumi di atas Hai; teks "7 / 20" |
| Navigasi | Website Desktop: rail kiri (`256px`) berisi 6 menu inti (`Beranda · Kana · Tata Bahasa · Kosakata · Kanji · Dasbor`) + toggle Dark Mode di header. Website Tampilan Mobile (`< 768px`): bar bawah tepat 5 tab (`Kana · Bahasa · Kanji · Kosakata · Dasbor`). Menu Tes, Hafalan SRS, dan Riwayat Skor diakses terpusat dari **Dasbor** |
| Animasi | `motion`, durasi 150–250 ms, *ease-out*. Hormati `prefers-reduced-motion` |

### 7.1 Pemetaan Komponen Desain ke Struktur Folder Frontend (`apps/web/src/`)
Agar implementasi kode konsisten dengan arsitektur di [DEVELOPMENT_PLAN.md §3.1](./DEVELOPMENT_PLAN.md):
- **Token CSS & Font (`styles/globals.css`)**: Mendefinisikan variabel CSS `--background` s.d. `--destructive` dan mengimpor `@fontsource/noto-sans-jp` serta `@fontsource/noto-serif-jp`.
- **Primitif UI (`components/ui/`)**: Komponen dasar `shadcn/ui` yang telah disesuaikan radius (`4px`/`6px`) dan border-nya (`1px Hai`).
- **Komponen Khas Jepang (`components/japanese/`)**:
  - `GenkoGrid.tsx` — Kotak latihan *genkō yōshi* dengan garis bantu silang putus-putus.
  - `HankoStamp.tsx` — Stempel merah Shu `正` untuk umpan balik jawaban benar.
  - `AudioButton.tsx` — Tombol suara Web Speech API (`ja-JP`).
  - `FuriganaText.tsx` — Pembungkus teks Jepang `<ruby lang="ja">`.
- **Komponen Spesifik Fitur (`features/<fitur>/components/`)**:
  - `features/grammar/components/SentenceDiagram.tsx` — Diagram blok kalimat S-O-P vs S-P-O.
  - `features/kanji/components/KanjiStrokeViewer.tsx` — Animator urutan goresan SVG KanjiVG.

## 8. Daftar Layar untuk Stitch
| Prioritas | Layar |
|---|---|
| P0 | Beranda (tamu): layout editorial asimetris, satu karakter あ besar di grid, peta 5 tahap belajar sebagai daftar bernomor |
| P0 | Masuk / Daftar |
| P0 | Dasbor (login) |
| P0 | Tabel Hiragana/Katakana + panel detail kana |
| P0 | Setup tes kana → layar soal (pilihan ganda & ketik) → layar hasil |
| P0 | Daftar bab tata bahasa + halaman pelajaran dengan diagram S-O-P |
| P0 | Layar soal tata bahasa (pilih partikel, konjugasi, susun kalimat) |
| P0 | Detail kanji dengan animasi goresan + onyomi/kunyomi |
| P0 | Sesi hafalan SRS (kartu flash + 4 tombol nilai) |
| P1 | Riwayat skor (tabel) |
| P1 | Daftar kosakata per bab, daftar kanji |
| P2 | Halaman atribusi, 404 |

## 9. Prompt Dasar untuk Stitch
> "Samido", a modern editorial web app for Indonesian learners of Japanese. Warm cream paper background (#F5F0E6), deep sumi-ink black text and primary buttons (#1F1B16), vermilion hanko-red accent (#B5432A) used sparingly, muted matcha green (#5E6E3A) for success. Typography-led layout with Noto Serif JP for large Japanese characters and Noto Sans JP for UI. Thin 1px warm-grey borders (#D9D0C1), 4–6px corner radius, no gradients, no blur, no glow, no blue or purple, no emoji, no stock illustrations. Japanese characters shown very large inside genkō yōshi practice squares with dashed center guide lines. Asymmetric, generous white space, book-like chapter numbering. UI copy in Bahasa Indonesia.
