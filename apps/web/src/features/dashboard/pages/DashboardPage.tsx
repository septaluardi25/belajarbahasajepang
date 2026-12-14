import { ArrowRight, CheckSquare, FileText, Layers } from "lucide-react";
import { Link } from "react-router";

import { LoadingState } from "../../../components/common/LoadingState";
import { cn } from "../../../lib/utils";
import { usePreferenceStore } from "../../../stores/preference.store";
import { useProgressSummary } from "../api/dashboard.api";
import { QuizHistorySection } from "../components/QuizHistorySection";

function getGreetingByHour(): string {
  const hour = new Date().getHours();
  if (hour >= 4 && hour < 11) return "Selamat Pagi";
  if (hour >= 11 && hour < 15) return "Selamat Siang";
  if (hour >= 15 && hour < 18) return "Selamat Sore";
  return "Selamat Malam";
}

function toPercent(completed: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.round((completed / total) * 100));
}

export default function DashboardPage() {
  const dailyNewCards = usePreferenceStore((s) => s.dailyNewCards);
  const { data, isLoading, isError, refetch } = useProgressSummary();

  if (isLoading) {
    return <LoadingState label="Memuat ringkasan kemajuan belajar Anda..." />;
  }

  if (isError || !data) {
    return (
      <div className="rounded-[6px] border border-benicha bg-kinari p-6 text-sm text-benicha">
        <p className="mt-0 font-semibold">
          Gagal memuat ringkasan dasbor belajar.
        </p>
        <p className="mt-1 mb-4 text-nezumi">
          Muat ulang halaman untuk memulihkan ringkasan progres belajar lokal
          Anda.
        </p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="inline-flex min-h-[40px] items-center rounded-[4px] border border-sumi bg-sumi px-4 py-2 text-xs font-medium text-washi transition-opacity hover:opacity-90"
        >
          Muat Ulang Ringkasan
        </button>
      </div>
    );
  }

  const totalSyllabusUnits =
    data.hiraganaRowsTotal +
    data.katakanaRowsTotal +
    data.grammarChaptersTotal;
  const completedSyllabusUnits =
    data.hiraganaRowsCompleted +
    data.katakanaRowsCompleted +
    data.grammarChaptersCompleted;
  const overallPct = toPercent(completedSyllabusUnits, totalSyllabusUnits);

  const isBrandNewUser =
    completedSyllabusUnits === 0 &&
    data.srsTotalCards === 0 &&
    data.recentQuizzes.length === 0;

  return (
    <div className="flex w-full min-w-0 flex-col gap-6">
      {/* Header + Silabus N5 Progress */}
      <header className="flex flex-col justify-between gap-4 border-b border-hai pb-5 md:flex-row md:items-end">
        <div className="max-w-xl space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-nezumi">
            <span>Buku Siswa N5</span>
            <span className="text-hai">/</span>
            <span lang="ja" className="font-serif text-sumi">
              学習帳
            </span>
          </div>

          <h1 className="m-0 font-serif text-2xl font-semibold tracking-tight text-sumi sm:text-3xl">
            {getGreetingByHour()} — Dasbor Progres Belajar
          </h1>

          <p className="m-0 text-sm text-nezumi">
            {isBrandNewUser
              ? "Buku latihan Anda siap dimulai. Pilih tes di bawah atau lanjutkan materi N5 Anda."
              : `Progres silabus tercapai ${overallPct}% (${completedSyllabusUnits} dari ${totalSyllabusUnits} unit materi N5 selesai).`}
          </p>
        </div>

        {/* Silabus N5 Progress Pill (Dipertahankan) */}
        <div className="flex items-center gap-3 rounded-[6px] border border-hai bg-kinari px-4 py-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] border border-shu/40 bg-washi font-serif text-sm font-bold text-shu">
            <span lang="ja">進</span>
          </div>
          <div className="min-w-[130px] flex-1">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[10px] font-medium uppercase tracking-wider text-nezumi">
                Silabus N5
              </span>
              <span className="text-sm font-semibold text-sumi tabular-nums">
                {overallPct}% Selesai
              </span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-[2px] bg-surface-container">
              <div
                className={cn(
                  "h-full transition-all",
                  overallPct === 100 ? "bg-matcha" : "bg-shu",
                )}
                style={{ width: `${overallPct}%` }}
              />
            </div>
          </div>
        </div>
      </header>

      {/* 2-Column Top Grid: Menu Tes Terkategori & Hafalan SRS */}
      <section
        aria-label="Menu Tes dan Hafalan Harian"
        className="grid grid-cols-1 gap-4 md:grid-cols-2"
      >
        {/* Card 1: Menu Tes Terpadu dengan Kategori */}
        <article className="flex flex-col justify-between rounded-[6px] border border-hai bg-kinari p-5 shadow-paper">
          <div>
            <div className="flex items-center justify-between gap-2 border-b border-hai pb-2.5">
              <h2 className="m-0 font-serif text-lg font-bold text-sumi">
                Menu Tes &amp; Latihan
              </h2>
              <span lang="ja" className="font-serif text-sm text-nezumi">
                試験
              </span>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2">
              <Link
                to="/tes?kategori=kana"
                className="flex items-center justify-between rounded-[4px] border border-hai bg-washi px-3.5 py-2.5 text-sm text-sumi no-underline transition-colors hover:border-sumi"
              >
                <span className="flex items-center gap-2.5 font-medium">
                  <CheckSquare
                    className="h-4 w-4 shrink-0 text-shu"
                    aria-hidden="true"
                  />
                  <span>Tes Membaca Kana</span>
                </span>
                <ArrowRight
                  className="h-3.5 w-3.5 shrink-0 text-nezumi"
                  aria-hidden="true"
                />
              </Link>

              <Link
                to="/tes?kategori=kosakata"
                className="flex items-center justify-between rounded-[4px] border border-hai bg-washi px-3.5 py-2.5 text-sm text-sumi no-underline transition-colors hover:border-sumi"
              >
                <span className="flex items-center gap-2.5 font-medium">
                  <Layers
                    className="h-4 w-4 shrink-0 text-matcha"
                    aria-hidden="true"
                  />
                  <span>Tes Kosakata &amp; Tematik N5</span>
                </span>
                <ArrowRight
                  className="h-3.5 w-3.5 shrink-0 text-nezumi"
                  aria-hidden="true"
                />
              </Link>

              <Link
                to="/tes?kategori=tata-bahasa"
                className="flex items-center justify-between rounded-[4px] border border-hai bg-washi px-3.5 py-2.5 text-sm text-sumi no-underline transition-colors hover:border-sumi"
              >
                <span className="flex items-center gap-2.5 font-medium">
                  <FileText
                    className="h-4 w-4 shrink-0 text-shu"
                    aria-hidden="true"
                  />
                  <span>Tes Tata Bahasa (4 Tipe Soal)</span>
                </span>
                <ArrowRight
                  className="h-3.5 w-3.5 shrink-0 text-nezumi"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>
        </article>

        {/* Card 2: Hafalan SRS (Pintu Utama — Tampil Pertama di HP) */}
        <article
          className={cn(
            "order-first flex flex-col justify-between rounded-[6px] bg-kinari p-5 md:order-none",
            data.srsDueCount > 0
              ? "border-2 border-sumi shadow-paper"
              : "border border-hai",
          )}
        >
          <div>
            <div className="flex items-center justify-between gap-2 border-b border-hai pb-2.5">
              <div className="flex items-center gap-2">
                <h2 className="m-0 font-serif text-lg font-bold text-sumi">
                  Hafalan SRS
                </h2>
                <span
                  className={cn(
                    "h-2 w-2 rounded-full",
                    data.srsDueCount > 0 ? "bg-shu" : "bg-matcha",
                  )}
                />
              </div>
              <span lang="ja" className="font-serif text-sm text-nezumi">
                復習
              </span>
            </div>

            <div className="mt-3.5 grid grid-cols-3 gap-2 rounded-[4px] border border-hai bg-washi p-3 text-center">
              <div>
                <span className="block font-serif text-2xl font-bold leading-none text-sumi tabular-nums">
                  {data.srsDueCount}
                </span>
                <span className="mt-1 block text-[11px] text-nezumi">
                  Jatuh tempo
                </span>
              </div>
              <div className="border-x border-hai px-1">
                <span className="block font-serif text-2xl font-bold leading-none text-sumi tabular-nums">
                  {data.srsTotalCards}
                </span>
                <span className="mt-1 block text-[11px] text-nezumi">
                  Total kartu
                </span>
              </div>
              <div>
                <span className="block font-serif text-2xl font-bold leading-none text-sumi tabular-nums">
                  {dailyNewCards}
                </span>
                <span className="mt-1 block text-[11px] text-nezumi">
                  Baru/hari
                </span>
              </div>
            </div>

            <p className="mt-2.5 mb-0 text-xs text-nezumi">
              {data.srsTotalCards > 0
                ? "Ulangi kartu jatuh tempo hari ini dengan jadwal otomatis SM-2."
                : "Belum ada kartu di dek. Tambahkan dari Kosakata, Pelajaran Tematik, atau Kanji."}
            </p>
          </div>

          <div className="mt-4">
            {data.srsTotalCards > 0 ? (
              <Link
                to="/hafalan"
                className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-[4px] border border-sumi bg-sumi px-3 py-2 text-xs font-medium text-washi no-underline transition-opacity hover:opacity-90"
              >
                <span>
                  {data.srsDueCount > 0 ? "Mulai Hafalan" : "Buka Hafalan"}
                </span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ) : (
              <Link
                to="/kosakata"
                className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-[4px] border border-sumi bg-transparent px-3 py-2 text-xs font-medium text-sumi no-underline hover:bg-surface-container-high"
              >
                <span>Tambah Kartu dari Kosakata</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
          </div>
        </article>
      </section>

      {/* Full-Width Quiz History Section (w-full) */}
      <QuizHistorySection />
    </div>
  );
}
