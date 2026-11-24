# Referensi Desain Google Stitch: Samido ("Kertas & Tinta" — Responsive Website)

| Item | Nilai |
|---|---|
| Stitch Project ID | `9514591660006722864` (`projects/9514591660006722864`) |
| Judul Project | `Design System Implementation` |
| Target Platform | **Murni Aplikasi Website Responsif** (Tampilan Desktop & Tampilan Mobile Web di Browser — **Bukan** Aplikasi Native Mobile) |
| Status Audit Anti-AI-Slop | **LULUS (0 biru/ungu/neon, 0 gradien/blur, 0 ilustrasi klise)** |
| Manifest JSON | [stitch-manifest.json](./stitch-manifest.json) |
| Panduan Utama | [../DESIGN.md](../DESIGN.md) |

---

## 1. Hasil Audit Aturan Anti-"AI Slop" (Task F1.3)

| Kriteria Audit | Hasil Pemeriksaan pada Project `9514591660006722864` | Status |
|---|---|---|
| Bebas warna biru, ungu, indigo, cyan, atau neon | Seluruh token warna terkunci pada `Washi (#F5F0E6)`, `Kinari (#FBF8F2)`, `Sumi (#1F1B16)`, `Nezumi (#6B635A)`, `Hai (#D9D0C1)`, `Shu (#B5432A)`, `Matcha (#5E6E3A)`, `Kincha (#B07A1E)`, dan `Beni-cha (#8E2F25)`. | ✅ Lulus |
| Bebas gradien, glassmorphism, glow, dan blur shadow | Hanya menggunakan border `1px solid #D9D0C1` (Hai) dan bayangan kertas tajam tanpa blur (`2px 2px 0px #1F1B16`). | ✅ Lulus |
| Tipografi & Hierarki Editorial | Karakter Jepang dan headline menggunakan `Noto Serif JP`; teks UI dan penjelasan menggunakan `Noto Sans JP`; angka skor memakai `tabular-nums`. | ✅ Lulus |
| Motif Khas Buku Latihan Jepang | Menggunakan kotak latihan *genkō yōshi* dengan garis silang putus-putus, stempel merah *hanko* (`正` / `完`), penomoran bab `第 N 課`, dan diagram kalimat S-O-P vs S-P-O. | ✅ Lulus |

---

## 2. Daftar 24 Layar Referensi Website (12 Desktop Web + 12 Mobile Web)

> **Catatan Platform:** Seluruh layar di bawah ini adalah untuk **satu aplikasi Website React (`apps/web`) yang responsif di browser** (lebar desktop `1280px` dan lebar browser mobile `360px`–`390px`), **bukan** aplikasi native Android/iOS.

| Prioritas | Fitur & Rute | Desktop Web Screen ID (`1280px`) | Mobile Web Screen ID (`390px`) |
|---|---|---|---|
| **P0** | **Beranda** (`/`) | `68376417f0d84eefbc6349eb0f5db0e5` | `fa33f4047ad44cf190d89c4afa8ac237` |
| **P0** | **Masuk & Daftar** (`/masuk`, `/daftar`) | `743c14db6056460b99760e454ef0e0a8` | `98746e7da25443e1b660bf60e195fcc6` |
| **P0** | **Dasbor Siswa** (`/dasbor`) | `b5460eb248954c2693c0337c158aac27` | `eb23b4c9f4684af89358228f92a46bea` |
| **P0** | **Tabel & Detail Kana** (`/kana/:script`) | `c5993157f1fb473f9d98974ad242327c` | `7cb7038f641448769aa46ef46da1fa97` |
| **P0** | **Sesi Tes Kana & Tata Bahasa** (`/tes/*/:id`) | `4a934cda37294c48a0bdca36f07366fd` | `ff6a0d216cd747ada2a526834c4b1fa8` |
| **P0** | **Hasil Evaluasi Tes** (`/tes/*/:id/hasil`) | `639b56e5cd5e4d689e6dcb60e8d0638b` | `d606a58cad1f4c93bad518727d451e8f` |
| **P0** | **Tata Bahasa & Diagram S-O-P** (`/tata-bahasa/:bab`) | `9da68e176445499d9607a2c04c83dee8` | `7121da711d8a43aba58de53e9731e31e` |
| **P0** | **Katalog & Detail Kanji N5** (`/kanji`, `/kanji/:char`) | `b4e0b6a3c2964d37b36211a40e1540ab` | `f95452f8029b45daa4afee272a212288` |
| **P0** | **Sesi Hafalan SRS** (`/hafalan`) | `d8145a569c3347b287f4bd450bd29d0b` | `eeb6d03177b14c91af5b0295b3c72777` |
| **P1** | **Daftar Kosakata per Bab** (`/kosakata/:bab`) | `43774e41069b44c7bb792668fafcf815` | `ee9a3c1e18d8477bb18061bcd0d940cc` |
| **P1** | **Riwayat Skor & Evaluasi** (`/riwayat`) | `2668d09dd64d40a19868654be6add304` | `5bd0181b47aa46c8bc42c5ba5ebf8cb2` |
| **P2** | **Atribusi & Lisensi Terbuka** (`/atribusi`) | `d5ed93722d084e87a46a7f11a2483c68` | `eb5d09f232eb4700a304f5f8826329cc` |
| **P2** | **Halaman 404** (`*`) | `ca05209f76eb42b1888140fc18d0ff55` | `461e88c9b8664329b11f73b9235735ff` |
