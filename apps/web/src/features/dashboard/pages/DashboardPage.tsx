import {
  ArrowRight,
  BookOpen,
  CheckSquare,
  FileText,
  Grid,
  History,
  Layers,
  Repeat,
} from "lucide-react";
import { Link } from "react-router";

import { LoadingState } from "../../../components/common/LoadingState";
import { Badge } from "../../../components/ui/badge";
import { cn } from "../../../lib/utils";
import { usePreferenceStore } from "../../../stores/preference.store";
import { useProgressSummary } from "../api/dashboard.api";

function getGreetingByHour(): string {
  const hour = new Date().getHours();
  if (hour >= 4 && hour < 11) return "Selamat Pagi";
  if (hour >= 11 && hour < 15) return "Selamat Siang";
  if (hour >= 15 && hour < 18) return "Selamat Sore";
  return "Selamat Malam";
}

function formatDateWib(iso: string): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function toPercent(completed: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.round((completed / total) * 100));
}

export default function DashboardPage() {
  const dailyNewCards = usePreferenceStore((state) => state.dailyNewCards);
  const showFurigana = usePreferenceStore((state) => state.showFurigana);
  const showRomaji = usePreferenceStore((state) => state.showRomaji);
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
          Muat ulang halaman untuk memulihkan ringkasan progres belajar lokal Anda.
        </p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="inline-flex min-h-[40px] items-center rounded-[4px] border border-sumi bg-sumi px-4 py-2 text-xs font-medium text-washi hover:bg-black"
        >
          Muat Ulang Ringkasan
        </button>
      </div>
    );
  }

  const hiraPct = toPercent(data.hiraganaRowsCompleted, data.hiraganaRowsTotal);
  const kataPct = toPercent(data.katakanaRowsCompleted, data.katakanaRowsTotal);
  const grammarPct = toPercent(
    data.grammarChaptersCompleted,
    data.grammarChaptersTotal,
  );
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

  const nextChapterDisplay = Math.min(
    data.grammarChaptersCompleted + 1,
    data.grammarChaptersTotal,
  );

  return (
    <div className="flex flex-col gap-8">
        {/* Student Header & Daily Quota Bar (Stitch Editorial Header) */}
        <header className="flex flex-col justify-between gap-5 border-b border-hai pb-6 md:flex-row md:items-end">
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
                ? "Buku latihan Anda siap dimulai. Ikuti urutan 5 tahap belajar mulai dari 46 huruf dasar Hiragana — seluruh progres tersimpan otomatis di browser ini."
                : `Progres silabus tercapai ${overallPct}% (${completedSyllabusUnits} dari ${totalSyllabusUnits} unit materi N5 selesai). Tersimpan otomatis di browser ini.`}
            </p>
          </div>

          {/* Real Data Status Pills */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2.5 rounded-[6px] border border-hai bg-kinari px-3.5 py-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-[2px] border border-shu/40 bg-washi font-serif text-xs font-bold text-shu">
                <span lang="ja">進</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-medium uppercase tracking-wider text-nezumi">
                  Silabus N5
                </span>
                <span className="text-sm font-semibold text-sumi tabular-nums">
                  {overallPct}% Selesai
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 rounded-[6px] border border-hai bg-kinari px-3.5 py-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-[2px] border border-hai bg-washi text-sumi">
                <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-medium uppercase tracking-wider text-nezumi">
                  Batas Kartu Baru
                </span>
                <span className="text-sm font-semibold text-sumi tabular-nums">
                  {dailyNewCards} kartu/hari
                </span>
              </div>
            </div>

            <Link
              to="/riwayat"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[4px] border border-sumi bg-transparent px-3.5 py-2 text-xs font-medium text-sumi no-underline transition-colors hover:bg-surface-container-high"
            >
              <History className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Riwayat Skor</span>
            </Link>
          </div>
        </header>

        {/* Recommended Next Action Card (API_DOCUMENTATION.md §8.2 Priority Engine) */}
        <section
          aria-labelledby="next-action-heading"
          className="rounded-[6px] border-2 border-sumi bg-kinari p-5 shadow-paper sm:p-6"
        >
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="flex items-start gap-4">
              <div
                aria-hidden="true"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[4px] border-2 border-shu bg-washi font-serif text-lg font-bold text-shu"
              >
                <span lang="ja">次</span>
              </div>
              <div className="space-y-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-shu">
                  Rekomendasi Langkah Berikutnya
                </span>
                <h2
                  id="next-action-heading"
                  className="m-0 font-serif text-xl font-semibold text-sumi"
                >
                  {data.nextAction.title}
                </h2>
                <p className="m-0 text-sm text-nezumi">
                  {data.nextAction.description}
                </p>
              </div>
            </div>

            <Link
              to={data.nextAction.href}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-[4px] border border-sumi bg-sumi px-5 py-2.5 text-sm font-medium text-washi no-underline transition-colors hover:bg-black"
            >
              <span>Lanjutkan Sekarang</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* 4-Column Metric Bento Grid (Stitch Editorial Bento) */}
        <section
          aria-label="Ringkasan Progres Fitur"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          {/* Metric 1: Hiragana */}
          <article className="flex flex-col justify-between rounded-[6px] border border-hai bg-kinari p-5">
            <div className="mb-4 flex items-start justify-between gap-2">
              <div>
                <span className="text-[11px] font-medium uppercase tracking-wider text-nezumi">
                  Silabus 01
                </span>
                <h3 className="mt-0.5 mb-0 font-serif text-lg font-semibold text-sumi">
                  Hiragana
                </h3>
              </div>
              {hiraPct === 100 ? (
                <span
                  lang="ja"
                  title="Tuntas"
                  className="inline-flex h-8 w-8 -rotate-3 items-center justify-center rounded-[2px] border-2 border-shu font-serif text-sm font-bold text-shu"
                >
                  済
                </span>
              ) : (
                <span
                  lang="ja"
                  className="rounded-[2px] border border-hai bg-washi px-2 py-0.5 font-serif text-sm text-nezumi"
                >
                  あ
                </span>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-baseline justify-between text-sm">
                <span className="font-medium text-sumi tabular-nums">
                  {data.hiraganaRowsCompleted} / {data.hiraganaRowsTotal} Baris
                </span>
                <span
                  className={cn(
                    "font-semibold tabular-nums",
                    hiraPct === 100 ? "text-matcha" : "text-shu",
                  )}
                >
                  {hiraPct}%
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden bg-surface-container">
                <div
                  className={cn(
                    "h-full transition-all",
                    hiraPct === 100 ? "bg-matcha" : "bg-shu",
                  )}
                  style={{ width: `${hiraPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-nezumi">46 huruf dasar</span>
                <Link
                  to="/kana/hiragana"
                  className="text-xs font-medium text-sumi underline decoration-shu underline-offset-4 hover:text-shu"
                >
                  Buka →
                </Link>
              </div>
            </div>
          </article>

          {/* Metric 2: Katakana */}
          <article className="flex flex-col justify-between rounded-[6px] border border-hai bg-kinari p-5">
            <div className="mb-4 flex items-start justify-between gap-2">
              <div>
                <span className="text-[11px] font-medium uppercase tracking-wider text-nezumi">
                  Silabus 02
                </span>
                <h3 className="mt-0.5 mb-0 font-serif text-lg font-semibold text-sumi">
                  Katakana
                </h3>
              </div>
              {kataPct === 100 ? (
                <span
                  lang="ja"
                  title="Tuntas"
                  className="inline-flex h-8 w-8 -rotate-3 items-center justify-center rounded-[2px] border-2 border-shu font-serif text-sm font-bold text-shu"
                >
                  済
                </span>
              ) : (
                <span
                  lang="ja"
                  className="rounded-[2px] border border-hai bg-washi px-2 py-0.5 font-serif text-sm text-nezumi"
                >
                  ア
                </span>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-baseline justify-between text-sm">
                <span className="font-medium text-sumi tabular-nums">
                  {data.katakanaRowsCompleted} / {data.katakanaRowsTotal} Baris
                </span>
                <span
                  className={cn(
                    "font-semibold tabular-nums",
                    kataPct === 100 ? "text-matcha" : "text-sumi",
                  )}
                >
                  {kataPct}%
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden bg-surface-container">
                <div
                  className={cn(
                    "h-full transition-all",
                    kataPct === 100 ? "bg-matcha" : "bg-sumi",
                  )}
                  style={{ width: `${kataPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-nezumi">Kata serapan asing</span>
                <Link
                  to="/kana/katakana"
                  className="text-xs font-medium text-sumi underline decoration-shu underline-offset-4 hover:text-shu"
                >
                  Buka →
                </Link>
              </div>
            </div>
          </article>

          {/* Metric 3: Tata Bahasa N5 */}
          <article className="flex flex-col justify-between rounded-[6px] border border-hai bg-kinari p-5">
            <div className="mb-4 flex items-start justify-between gap-2">
              <div>
                <span className="text-[11px] font-medium uppercase tracking-wider text-nezumi">
                  Silabus 03
                </span>
                <h3 className="mt-0.5 mb-0 font-serif text-lg font-semibold text-sumi">
                  Tata Bahasa N5
                </h3>
              </div>
              {grammarPct === 100 ? (
                <span
                  lang="ja"
                  title="Tuntas"
                  className="inline-flex h-8 w-8 -rotate-3 items-center justify-center rounded-[2px] border-2 border-shu font-serif text-sm font-bold text-shu"
                >
                  済
                </span>
              ) : (
                <span
                  lang="ja"
                  className="rounded-[2px] border border-hai bg-washi px-2 py-0.5 font-serif text-xs font-medium text-nezumi"
                >
                  第{nextChapterDisplay}課
                </span>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-baseline justify-between text-sm">
                <span className="font-medium text-sumi tabular-nums">
                  {data.grammarChaptersCompleted} / {data.grammarChaptersTotal}{" "}
                  Bab
                </span>
                <span
                  className={cn(
                    "font-semibold tabular-nums",
                    grammarPct === 100 ? "text-matcha" : "text-sumi",
                  )}
                >
                  {grammarPct}%
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden bg-surface-container">
                <div
                  className={cn(
                    "h-full transition-all",
                    grammarPct === 100 ? "bg-matcha" : "bg-kincha",
                  )}
                  style={{ width: `${grammarPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-nezumi">Pola S-O-P &amp; partikel</span>
                <Link
                  to="/tata-bahasa"
                  className="text-xs font-medium text-sumi underline decoration-shu underline-offset-4 hover:text-shu"
                >
                  Buka →
                </Link>
              </div>
            </div>
          </article>

          {/* Metric 4: Antrean SRS Hari Ini */}
          <article
            className={cn(
              "flex flex-col justify-between rounded-[6px] bg-kinari p-5",
              data.srsDueCount > 0
                ? "border-2 border-sumi shadow-paper"
                : "border border-hai",
            )}
          >
            <div>
              <div className="flex items-start justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-shu">
                  Hafalan SRS Hari Ini
                </span>
                <span
                  className={cn(
                    "h-2 w-2 rounded-full",
                    data.srsDueCount > 0 ? "bg-shu" : "bg-matcha",
                  )}
                />
              </div>

              <div className="mt-2 flex items-baseline gap-1.5">
                <span className="font-serif text-4xl font-semibold leading-none text-sumi tabular-nums">
                  {data.srsDueCount}
                </span>
                <span className="text-xs text-nezumi">kartu jatuh tempo</span>
              </div>

              <p className="mt-1.5 mb-0 text-xs text-nezumi tabular-nums">
                {data.srsTotalCards > 0
                  ? `Total ${data.srsTotalCards} kartu aktif di dek hafalan Anda.`
                  : "Belum ada kartu di dek. Tambahkan dari Kosakata atau Kanji."}
              </p>
            </div>

            <div className="mt-4">
              {data.srsTotalCards > 0 ? (
                <Link
                  to="/hafalan"
                  className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-[4px] border border-sumi bg-sumi px-3 py-2 text-xs font-medium text-washi no-underline hover:bg-black"
                >
                  <span>
                    {data.srsDueCount > 0
                      ? "Mulai Sesi Hafalan"
                      : "Lihat Status Hafalan"}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              ) : (
                <Link
                  to="/kosakata"
                  className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-[4px] border border-sumi bg-transparent px-3 py-2 text-xs font-medium text-sumi no-underline hover:bg-surface-container-high"
                >
                  <span>Tambah Dek Kosakata</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}
            </div>
          </article>
        </section>

        {/* Asymmetrical Bottom Section: 5 Riwayat Tes Terakhir (7 cols) & Pintasan Cepat (5 cols) */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Left: 5 Riwayat Tes Terakhir */}
          <section
            aria-labelledby="recent-quizzes-heading"
            className="rounded-[6px] border border-hai bg-kinari p-5 sm:p-6 lg:col-span-7"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-hai pb-3">
              <div className="flex items-baseline gap-2">
                <h2
                  id="recent-quizzes-heading"
                  className="m-0 font-serif text-lg font-semibold text-sumi"
                >
                  5 Riwayat Tes Terakhir
                </h2>
                <span lang="ja" className="font-serif text-xs text-nezumi">
                  （最近の記録）
                </span>
              </div>
              <Link
                to="/riwayat"
                className="text-xs font-medium text-sumi underline decoration-shu underline-offset-4 hover:text-shu"
              >
                Lihat Semua Riwayat →
              </Link>
            </div>

            {data.recentQuizzes.length === 0 ? (
              <div className="rounded-[4px] border border-dashed border-hai bg-washi p-6 text-center">
                <p className="m-0 font-serif text-base font-medium text-sumi">
                  Belum ada riwayat tes yang diselesaikan
                </p>
                <p className="mt-1 mb-4 text-xs text-nezumi">
                  Uji kecepatan membaca kata Kana atau ketepatan partikel Tata
                  Bahasa N5 untuk mencatat skor perdana Anda.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <Link
                    to="/tes/kana"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[4px] border border-sumi bg-sumi px-4 py-2 text-xs font-medium text-washi no-underline hover:bg-black"
                  >
                    <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Mulai Tes Kana</span>
                  </Link>
                  <Link
                    to="/tes/tata-bahasa"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[4px] border border-sumi bg-transparent px-4 py-2 text-xs font-medium text-sumi no-underline hover:bg-surface-container-high"
                  >
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Mulai Tes Tata Bahasa</span>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-hai">
                {data.recentQuizzes.map((quiz) => {
                  const resultHref =
                    quiz.kind === "kana"
                      ? `/tes/kana/${quiz.sessionId}/hasil`
                      : `/tes/tata-bahasa/${quiz.sessionId}/hasil`;
                  const scoreBadgeVariant =
                    quiz.scorePercent >= 80
                      ? "matcha"
                      : quiz.scorePercent >= 60
                        ? "kincha"
                        : "outline";
                  const isLowScore = quiz.scorePercent < 60;

                  return (
                    <div
                      key={quiz.sessionId}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-0"
                    >
                      <div className="flex items-center gap-3">
                        <Badge
                          variant={quiz.kind === "kana" ? "outline" : "shu"}
                        >
                          {quiz.kind === "kana"
                            ? "Tes Kana"
                            : "Tes Tata Bahasa"}
                        </Badge>
                        <div>
                          <p className="m-0 text-sm font-medium text-sumi">
                            Sesi #{quiz.sessionId}
                          </p>
                          <p className="m-0 text-xs text-nezumi tabular-nums">
                            {formatDateWib(quiz.finishedAt)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <Badge
                          variant={scoreBadgeVariant}
                          className={cn(
                            "font-mono text-xs font-semibold tabular-nums",
                            isLowScore &&
                              "border-benicha/40 bg-benicha/10 text-benicha",
                          )}
                        >
                          {quiz.scorePercent}%
                        </Badge>
                        <Link
                          to={resultHref}
                          className="text-xs font-medium text-sumi underline decoration-shu underline-offset-4 hover:text-shu"
                        >
                          Detail →
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Right: Pintasan Materi & Latihan + Info Penyimpanan Lokal */}
          <aside className="flex flex-col gap-4 lg:col-span-5">
            <section className="rounded-[6px] border border-hai bg-kinari p-5 sm:p-6">
              <div className="mb-3 flex items-center justify-between border-b border-hai pb-2.5">
                <h2 className="m-0 font-serif text-lg font-semibold text-sumi">
                  Pintasan Belajar
                </h2>
                <span className="text-xs text-nezumi">5 Fitur Inti</span>
              </div>

              <div className="grid grid-cols-1 gap-2">
                <Link
                  to="/tes/kana"
                  className="flex items-center justify-between rounded-[4px] border border-hai bg-washi px-3.5 py-2.5 text-sm text-sumi no-underline transition-colors hover:border-sumi"
                >
                  <span className="flex items-center gap-2.5 font-medium">
                    <CheckSquare
                      className="h-4 w-4 text-shu"
                      aria-hidden="true"
                    />
                    <span>Tes Membaca Kata Kana</span>
                  </span>
                  <ArrowRight
                    className="h-3.5 w-3.5 text-nezumi"
                    aria-hidden="true"
                  />
                </Link>

                <Link
                  to="/tes/tata-bahasa"
                  className="flex items-center justify-between rounded-[4px] border border-hai bg-washi px-3.5 py-2.5 text-sm text-sumi no-underline transition-colors hover:border-sumi"
                >
                  <span className="flex items-center gap-2.5 font-medium">
                    <FileText
                      className="h-4 w-4 text-shu"
                      aria-hidden="true"
                    />
                    <span>Tes Tata Bahasa (4 Tipe Soal)</span>
                  </span>
                  <ArrowRight
                    className="h-3.5 w-3.5 text-nezumi"
                    aria-hidden="true"
                  />
                </Link>

                <Link
                  to="/kosakata"
                  className="flex items-center justify-between rounded-[4px] border border-hai bg-washi px-3.5 py-2.5 text-sm text-sumi no-underline transition-colors hover:border-sumi"
                >
                  <span className="flex items-center gap-2.5 font-medium">
                    <Layers
                      className="h-4 w-4 text-matcha"
                      aria-hidden="true"
                    />
                    <span>Kosakata N5 (Bab 1–25)</span>
                  </span>
                  <ArrowRight
                    className="h-3.5 w-3.5 text-nezumi"
                    aria-hidden="true"
                  />
                </Link>

                <Link
                  to="/kosakata?tab=tematik"
                  className="flex items-center justify-between rounded-[4px] border border-hai bg-washi px-3.5 py-2.5 text-sm text-sumi no-underline transition-colors hover:border-sumi"
                >
                  <span className="flex items-center gap-2.5 font-medium">
                    <Layers
                      className="h-4 w-4 text-shu"
                      aria-hidden="true"
                    />
                    <span>Pelajaran Tematik (Hari, Bulan, Jam, Warna)</span>
                  </span>
                  <ArrowRight
                    className="h-3.5 w-3.5 text-nezumi"
                    aria-hidden="true"
                  />
                </Link>

                <Link
                  to="/kanji"
                  className="flex items-center justify-between rounded-[4px] border border-hai bg-washi px-3.5 py-2.5 text-sm text-sumi no-underline transition-colors hover:border-sumi"
                >
                  <span className="flex items-center gap-2.5 font-medium">
                    <Grid className="h-4 w-4 text-sumi" aria-hidden="true" />
                    <span>106 Kanji N5 &amp; Urutan Goresan</span>
                  </span>
                  <ArrowRight
                    className="h-3.5 w-3.5 text-nezumi"
                    aria-hidden="true"
                  />
                </Link>

                <Link
                  to="/kanji/onyomi-kunyomi"
                  className="flex items-center justify-between rounded-[4px] border border-hai bg-washi px-3.5 py-2.5 text-sm text-sumi no-underline transition-colors hover:border-sumi"
                >
                  <span className="flex items-center gap-2.5 font-medium">
                    <BookOpen
                      className="h-4 w-4 text-nezumi"
                      aria-hidden="true"
                    />
                    <span>Panduan Onyomi &amp; Kunyomi</span>
                  </span>
                  <ArrowRight
                    className="h-3.5 w-3.5 text-nezumi"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </section>

            {/* Compact Local Storage Info */}
            <section className="rounded-[6px] border border-hai bg-kinari p-4 text-xs text-nezumi">
              <div className="flex items-center justify-between border-b border-hai pb-2">
                <span className="font-semibold uppercase tracking-wider text-sumi">
                  Penyimpanan Buku Latihan
                </span>
                <span className="font-mono uppercase text-matcha">
                  Lokal
                </span>
              </div>
              <dl className="mt-2.5 mb-0 space-y-1.5">
                <div className="flex justify-between gap-2">
                  <dt className="text-nezumi">Mode Penyimpanan</dt>
                  <dd className="m-0 font-medium text-sumi">
                    Otomatis di browser ini (localStorage)
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-nezumi">Preferensi Baca</dt>
                  <dd className="m-0 font-medium text-sumi">
                    Furigana {showFurigana ? "Aktif" : "Nonaktif"} ·
                    Romaji {showRomaji ? "Aktif" : "Nonaktif"}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-nezumi">Target Kartu Baru SRS</dt>
                  <dd className="m-0 font-medium text-sumi tabular-nums">
                    {dailyNewCards} kartu/hari
                  </dd>
                </div>
              </dl>
            </section>
          </aside>
        </div>
    </div>
  );
}
