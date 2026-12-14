import { Link, useNavigate } from "react-router";
import { ArrowLeft, BookOpen, Grid, Home, Search } from "lucide-react";
import { Button } from "../../../components/ui/button";

export default function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="w-full">
      {/* Top Breadcrumb / Folio Indicator (Stitch: 404 Lembar Tidak Ditemukan) */}
      <div className="flex items-center justify-between border-b border-hai bg-surface-container-low px-6 py-2 text-xs text-nezumi">
        <div className="flex items-center gap-2">
          <span className="uppercase tracking-widest">
            Glosarium &amp; Arsip N5
          </span>
          <span>/</span>
          <span className="font-medium text-shu" lang="ja">
            落丁 (Halaman Terlepas)
          </span>
        </div>
        <div className="flex items-center gap-1.5 tabular-nums">
          <span>REF: SM-404-NOT-FOUND</span>
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-shu" />
        </div>
      </div>

      <div className="flex flex-col gap-8 pt-6">
        {/* Top Chapter Bar */}
        <div className="flex flex-col justify-between gap-4 border-b border-hai pb-6 md:flex-row md:items-baseline">
          <div className="flex items-baseline gap-4">
            <span className="select-none font-serif-jp text-5xl font-semibold tracking-tighter text-nezumi/45 tabular-nums">
              404
            </span>
            <div>
              <span
                className="block text-xs font-semibold uppercase tracking-widest text-shu"
                lang="ja"
              >
                Dokumen Tak Terindeks · ページが見つかりません
              </span>
              <h1 className="mt-1 font-serif-jp text-3xl font-semibold tracking-tight text-sumi">
                Halaman Tidak Ditemukan
              </h1>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 rounded-[4px] border border-hai bg-surface-container px-3 py-1.5 text-xs text-sumi">
            <span>Kode Galat: Lembar 404 / Halaman Kosong</span>
          </div>
        </div>

        {/* Central Showcase: Genkō Yōshi '無' & Literary Prose */}
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="flex flex-col items-center justify-center lg:col-span-5">
            <div className="relative flex h-64 w-64 items-center justify-center overflow-hidden rounded-[6px] border border-hai bg-kinari p-4 paper-shadow sm:h-72 sm:w-72">
              <svg
                className="pointer-events-none absolute inset-0 h-full w-full stroke-hai"
                fill="none"
                aria-hidden="true"
              >
                <line
                  strokeDasharray="4 4"
                  strokeWidth="1"
                  x1="50%"
                  x2="50%"
                  y1="0%"
                  y2="100%"
                />
                <line
                  strokeDasharray="4 4"
                  strokeWidth="1"
                  x1="0%"
                  x2="100%"
                  y1="50%"
                  y2="50%"
                />
              </svg>
              <span
                className="absolute top-2 left-3 select-none text-xs text-nezumi/50"
                lang="ja"
              >
                む
              </span>
              <span
                className="absolute top-2 right-3 select-none text-xs text-nezumi/50"
                lang="ja"
              >
                ない
              </span>
              <span
                className="absolute bottom-2 left-3 select-none text-xs text-nezumi/50"
                lang="ja"
              >
                零
              </span>
              <span
                className="relative z-10 select-none font-serif-jp text-[108px] leading-none text-sumi"
                lang="ja"
              >
                無
              </span>
              <div
                className="absolute right-3 bottom-3 z-20 flex h-10 w-10 items-center justify-center rounded-[2px] bg-shu font-serif-jp text-lg font-bold text-on-accent shadow-[1px_1px_0px_var(--shadow-ink)]"
                lang="ja"
                title="Stempel 未 (Belum Ada)"
              >
                未
              </div>
            </div>
            <p className="mt-3 text-xs text-nezumi" lang="ja">
              Kanji: <strong>無 (MU / Kosong)</strong> · Belum tertoreh pada
              jilid ini
            </p>
          </div>

          <div className="flex flex-col gap-6 lg:col-span-7">
            <div className="max-w-[640px]">
              <div className="mb-2 flex items-center gap-2">
                <span className="inline-block h-2.5 w-2.5 bg-shu" />
                <span className="font-serif-jp text-xl font-semibold text-sumi">
                  Tinta Belum Kering atau Halaman Terlepas
                </span>
              </div>
              <p className="m-0 text-base leading-relaxed text-sumi/90">
                Lembar yang Anda cari mungkin telah dipindahkan, nomor bab belum
                diterbitkan, atau tautan terselip di antara arsip lembar{" "}
                <em>renshū-chō</em>. Goresan tinta dan riwayat belajar Anda
                tetap aman tersimpan.
              </p>
            </div>

            {/* S-O-P Syntax Diagram Callout */}
            <div className="max-w-[640px] rounded-[6px] border border-hai bg-surface-container p-4">
              <div className="mb-3 flex items-center justify-between text-xs">
                <span className="font-medium uppercase tracking-wider text-nezumi">
                  Analisis Sintaks Halaman (Diagram S-O-P)
                </span>
                <span className="font-semibold text-shu">Tata Bahasa N5</span>
              </div>
              <div className="flex flex-wrap items-end gap-6">
                <div className="flex flex-col items-center">
                  <span className="text-[11px] font-bold text-shu">
                    Subjek [S]
                  </span>
                  <span
                    className="border-b-2 border-shu pb-0.5 font-serif-jp text-lg text-sumi"
                    lang="ja"
                  >
                    このページは
                  </span>
                  <span className="mt-1 text-xs text-nezumi">Halaman ini</span>
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-[11px] font-bold text-matcha">
                    Keterangan [O]
                  </span>
                  <span
                    className="border-b-2 border-matcha pb-0.5 font-serif-jp text-lg text-sumi"
                    lang="ja"
                  >
                    どこにも
                  </span>
                  <span className="mt-1 text-xs text-nezumi">di mana pun</span>
                </div>
                <div className="flex flex-col items-center">
                  <span className="rounded-[2px] border border-kincha bg-kincha/15 px-1.5 text-[11px] font-bold text-sumi">
                    Predikat [P]
                  </span>
                  <span
                    className="border-b-2 border-kincha pb-0.5 font-serif-jp text-lg text-sumi"
                    lang="ja"
                  >
                    ありません
                  </span>
                  <span className="mt-1 text-xs text-nezumi">tidak ada.</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button type="button" onClick={() => void navigate(-1)}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Kembali ke Halaman Sebelumnya</span>
              </Button>
              <Link
                to="/dasbor"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-[4px] border border-sumi bg-kinari px-5 py-2 text-sm font-medium text-sumi no-underline hover:bg-surface-container-high"
              >
                <span>Buka Dasbor Belajar</span>
              </Link>
            </div>
          </div>
        </div>

        {/* 4 Recovery Path Navigation Cards */}
        <div className="grid grid-cols-1 gap-4 pt-4 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            to="/"
            className="flex flex-col justify-between rounded-[6px] border border-hai bg-kinari p-4 no-underline transition-colors hover:border-sumi"
          >
            <div>
              <div className="mb-2 flex items-center justify-between text-nezumi">
                <span className="font-serif-jp text-lg font-semibold">01</span>
                <Home className="h-4 w-4" aria-hidden="true" />
              </div>
              <h2 className="font-serif-jp text-lg font-semibold text-sumi">
                Beranda Editorial
              </h2>
              <p className="mt-1 text-xs text-nezumi">
                Kembali ke peta utama 5 tahap penguasaan bahasa Jepang N5.
              </p>
            </div>
            <span className="mt-4 text-xs font-semibold text-shu">
              Kembali ke Utama →
            </span>
          </Link>

          <Link
            to="/kana/hiragana"
            className="flex flex-col justify-between rounded-[6px] border border-hai bg-kinari p-4 no-underline transition-colors hover:border-sumi"
          >
            <div>
              <div className="mb-2 flex items-center justify-between text-nezumi">
                <span className="font-serif-jp text-lg font-semibold">02</span>
                <Grid className="h-4 w-4" aria-hidden="true" />
              </div>
              <h2 className="font-serif-jp text-lg font-semibold text-sumi">
                Tabel Huruf Kana
              </h2>
              <p className="mt-1 text-xs text-nezumi">
                Matriks Gojūon Hiragana &amp; Katakana lengkap dengan suara.
              </p>
            </div>
            <span className="mt-4 text-xs font-semibold text-matcha">
              Buka Tabel Kana →
            </span>
          </Link>

          <Link
            to="/tata-bahasa"
            className="flex flex-col justify-between rounded-[6px] border border-hai bg-kinari p-4 no-underline transition-colors hover:border-sumi"
          >
            <div>
              <div className="mb-2 flex items-center justify-between text-nezumi">
                <span className="font-serif-jp text-lg font-semibold">03</span>
                <BookOpen className="h-4 w-4" aria-hidden="true" />
              </div>
              <h2 className="font-serif-jp text-lg font-semibold text-sumi">
                Tata Bahasa N5
              </h2>
              <p className="mt-1 text-xs text-nezumi">
                Pelajari Bab 1–25, fungsi partikel dasar, dan diagram S-O-P.
              </p>
            </div>
            <span className="mt-4 text-xs font-semibold text-sumi underline decoration-kincha underline-offset-4">
              Buka Silabus Bab →
            </span>
          </Link>

          <Link
            to="/kanji"
            className="flex flex-col justify-between rounded-[6px] border border-hai bg-kinari p-4 no-underline transition-colors hover:border-sumi"
          >
            <div>
              <div className="mb-2 flex items-center justify-between text-nezumi">
                <span className="font-serif-jp text-lg font-semibold">04</span>
                <Search className="h-4 w-4" aria-hidden="true" />
              </div>
              <h2 className="font-serif-jp text-lg font-semibold text-sumi">
                Katalog Kanji N5
              </h2>
              <p className="mt-1 text-xs text-nezumi">
                Telusuri 106 kanji N5 beserta Onyomi, Kunyomi, dan goresan.
              </p>
            </div>
            <span className="mt-4 text-xs font-semibold text-sumi">
              Telusuri Kanji →
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}
