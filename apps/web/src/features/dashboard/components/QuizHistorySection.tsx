import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import type { QuizHistoryItemDto, QuizKind } from "@samido/shared";
import {
  ArrowDownUp,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import * as React from "react";
import { Link } from "react-router";

import { LoadingState } from "../../../components/common/LoadingState";
import { Badge } from "../../../components/ui/badge";
import { Button } from "../../../components/ui/button";
import { cn } from "../../../lib/utils";
import { useQuizHistory } from "../../kana-test/api/quizzes.api";

const columnHelper = createColumnHelper<QuizHistoryItemDto>();

function formatDurationShort(seconds: number | null): string {
  if (seconds === null || seconds <= 0) return "1d";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return mins > 0 ? `${mins}m ${secs}d` : `${secs}d`;
}

function getKindLabel(kind: QuizKind): string {
  if (kind === "kana") return "Tes Kana";
  if (kind === "vocabulary") return "Tes Kosakata";
  return "Tes Tata Bahasa";
}

function getKindBadgeVariant(kind: QuizKind): "shu" | "kincha" | "outline" {
  if (kind === "kana") return "shu";
  if (kind === "vocabulary") return "kincha";
  return "outline";
}

function getDetailPath(row: QuizHistoryItemDto): string {
  if (row.kind === "kana") return `/tes/kana/${row.sessionId}/hasil`;
  if (row.kind === "vocabulary") return `/tes/kosakata/${row.sessionId}/hasil`;
  return `/tes/tata-bahasa/${row.sessionId}/hasil`;
}

function formatConfigSummary(item: QuizHistoryItemDto): string {
  const cfg = item.config;
  if (item.kind === "kana") {
    const mode =
      cfg.mode === "hiragana"
        ? "Hiragana"
        : cfg.mode === "katakana"
          ? "Katakana"
          : "Campuran";
    const level = cfg.level ? `Level ${String(cfg.level)}` : "";
    const retry = cfg.retryFromSessionId
      ? ` (Ulang #${String(cfg.retryFromSessionId)})`
      : "";
    return `${mode} ${level}${retry}`.trim();
  }
  if (item.kind === "vocabulary") {
    if (cfg.scope === "chapters" && Array.isArray(cfg.chapters)) {
      const chs = cfg.chapters as number[];
      return chs.length > 4
        ? `${chs.length} Bab Kosakata`
        : `Bab ${chs.join(", ")}`;
    }
    if (Array.isArray(cfg.thematicSlugs)) {
      const slugs = cfg.thematicSlugs as string[];
      return slugs.length > 2
        ? `${slugs.length} Modul Tematik`
        : `Tematik: ${slugs.join(", ")}`;
    }
    return "Kosakata N5";
  }
  if (cfg.scope === "chapters" && Array.isArray(cfg.chapters)) {
    const chs = cfg.chapters as number[];
    return chs.length > 4 ? `${chs.length} Bab` : `Bab ${chs.join(", ")}`;
  }
  return `Topik: ${String(cfg.topic ?? "Umum")}`;
}

function formatFinishedDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

export function QuizHistorySection() {
  const [kindFilter, setKindFilter] = React.useState<"all" | QuizKind>("all");
  const [sort, setSort] = React.useState<
    "date_desc" | "date_asc" | "score_desc" | "score_asc"
  >("date_desc");
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState<10 | 20 | 50>(10);

  const historyQuery = useQuizHistory({
    kind: kindFilter === "all" ? undefined : kindFilter,
    page,
    pageSize,
    sort,
  });

  const toggleDateSort = () => {
    setPage(1);
    setSort((prev) => (prev === "date_desc" ? "date_asc" : "date_desc"));
  };

  const toggleScoreSort = () => {
    setPage(1);
    setSort((prev) => (prev === "score_desc" ? "score_asc" : "score_desc"));
  };

  const columns = React.useMemo(
    () => [
      columnHelper.accessor("finishedAt", {
        header: () => (
          <button
            type="button"
            onClick={toggleDateSort}
            className="inline-flex items-center gap-1.5 font-semibold text-sumi hover:text-shu"
          >
            <span>Tanggal Selesai</span>
            <ArrowDownUp className="h-3.5 w-3.5" />
          </button>
        ),
        cell: (info) => (
          <span className="font-mono text-xs text-sumi">
            {formatFinishedDate(info.getValue())}
          </span>
        ),
      }),
      columnHelper.accessor("kind", {
        header: "Jenis Tes",
        cell: (info) => {
          const val = info.getValue();
          return (
            <Badge variant={getKindBadgeVariant(val)}>
              {getKindLabel(val)}
            </Badge>
          );
        },
      }),
      columnHelper.display({
        id: "configSummary",
        header: "Cakupan Materi",
        cell: (info) => (
          <span className="text-xs font-medium text-sumi">
            {formatConfigSummary(info.row.original)}
          </span>
        ),
      }),
      columnHelper.accessor("scorePercent", {
        header: () => (
          <button
            type="button"
            onClick={toggleScoreSort}
            className="inline-flex items-center gap-1.5 font-semibold text-sumi hover:text-shu"
          >
            <span>Skor</span>
            <ArrowDownUp className="h-3.5 w-3.5" />
          </button>
        ),
        cell: (info) => {
          const row = info.row.original;
          return (
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "font-mono text-sm font-bold tabular-nums",
                  row.scorePercent >= 80
                    ? "text-matcha"
                    : row.scorePercent >= 60
                      ? "rounded-[2px] border border-kincha bg-kincha/15 px-1.5 text-sumi"
                      : "text-benicha",
                )}
              >
                {row.scorePercent}%
              </span>
              <span className="font-mono text-xs text-nezumi tabular-nums">
                ({row.correct}/{row.total})
              </span>
            </div>
          );
        },
      }),
      columnHelper.accessor("durationSeconds", {
        header: "Durasi",
        cell: (info) => (
          <span className="font-mono text-xs text-nezumi tabular-nums">
            {formatDurationShort(info.getValue())}
          </span>
        ),
      }),
      columnHelper.display({
        id: "actions",
        header: "Evaluasi",
        cell: (info) => {
          const row = info.row.original;
          return (
            <Link
              to={getDetailPath(row)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-shu hover:underline"
            >
              <span>Detail</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          );
        },
      }),
    ],
    [],
  );

  const items = historyQuery.data?.items ?? [];
  const pagination = historyQuery.data?.pagination ?? {
    page: 1,
    pageSize,
    totalItems: 0,
    totalPages: 1,
  };

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: items,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    manualSorting: true,
    pageCount: pagination.totalPages,
  });

  return (
    <section
      id="riwayat"
      aria-labelledby="quiz-history-heading"
      className="w-full min-w-0 space-y-4"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-hai pb-3">
        <div className="flex flex-wrap items-baseline gap-2">
          <h2
            id="quiz-history-heading"
            className="m-0 font-serif text-xl font-bold text-sumi"
          >
            Riwayat Skor &amp; Evaluasi Tes
          </h2>
          <span lang="ja" className="font-serif text-xs text-nezumi">
            （学習履歴）
          </span>
        </div>
        <span className="font-mono text-xs text-nezumi tabular-nums">
          Total {pagination.totalItems} sesi selesai
        </span>
      </div>

      {/* Filter & Sort Controls Bar */}
      <div className="flex w-full min-w-0 flex-col gap-3 rounded-[6px] border border-hai bg-kinari p-3.5 sm:p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { key: "all", label: "Semua" },
              { key: "kana", label: "Tes Kana" },
              { key: "vocabulary", label: "Tes Kosakata" },
              { key: "grammar", label: "Tes Tata Bahasa" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setKindFilter(tab.key);
                setPage(1);
              }}
              className={cn(
                "rounded-[4px] border px-2.5 py-1.5 text-xs font-medium transition-colors sm:px-3",
                kindFilter === tab.key
                  ? "border-shu bg-shu text-on-accent"
                  : "border-hai bg-washi text-sumi hover:border-sumi",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="flex items-center gap-1.5 text-xs text-nezumi">
            <span>Urutkan:</span>
            <select
              value={sort}
              onChange={(e) => {
                setSort(
                  e.target.value as
                    | "date_desc"
                    | "date_asc"
                    | "score_desc"
                    | "score_asc",
                );
                setPage(1);
              }}
              className="rounded-[4px] border border-hai bg-washi px-2 py-1.5 text-xs font-medium text-sumi focus:outline-2 focus:outline-shu"
            >
              <option value="date_desc">Terbaru</option>
              <option value="date_asc">Terlama</option>
              <option value="score_desc">Skor Tertinggi</option>
              <option value="score_asc">Skor Terendah</option>
            </select>
          </label>

          <label className="flex items-center gap-1.5 text-xs text-nezumi">
            <span>Tampil:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value) as 10 | 20 | 50);
                setPage(1);
              }}
              className="rounded-[4px] border border-hai bg-washi px-2 py-1.5 text-xs font-medium text-sumi focus:outline-2 focus:outline-shu"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </label>
        </div>
      </div>

      {/* Content */}
      {historyQuery.isLoading ? (
        <LoadingState label="Memuat riwayat sesi tes..." />
      ) : items.length === 0 ? (
        <div className="w-full rounded-[6px] border border-dashed border-hai bg-kinari p-8 text-center">
          <p className="m-0 font-serif text-base font-medium text-sumi">
            Belum ada riwayat sesi tes yang diselesaikan
          </p>
          <p className="mt-1 mb-4 text-xs text-nezumi">
            Mulai Tes Kana, Tes Kosakata, atau Tes Tata Bahasa untuk mencatat
            skor dan memantau perkembangan Anda.
          </p>
          <Link to="/tes">
            <Button size="sm">Buka Pusat Tes →</Button>
          </Link>
        </div>
      ) : (
        <div className="w-full min-w-0 overflow-hidden rounded-[6px] border border-hai bg-kinari shadow-paper">
          {/* Mobile Stacked Cards (< md) — Zero Overflow at 360px */}
          <div className="divide-y divide-hai md:hidden">
            {items.map((row) => (
              <div key={row.sessionId} className="space-y-2.5 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant={getKindBadgeVariant(row.kind)}>
                    {getKindLabel(row.kind)}
                  </Badge>
                  <span className="font-mono text-[11px] text-nezumi tabular-nums">
                    {formatFinishedDate(row.finishedAt)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="min-w-0 break-words font-medium text-sumi">
                    {formatConfigSummary(row)}
                  </span>
                  <span className="shrink-0 font-mono text-[11px] text-nezumi tabular-nums">
                    {formatDurationShort(row.durationSeconds)}
                  </span>
                </div>

                <div className="flex items-center justify-between border-t border-hai/60 pt-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "font-mono text-sm font-bold tabular-nums",
                        row.scorePercent >= 80
                          ? "text-matcha"
                          : row.scorePercent >= 60
                            ? "rounded-[2px] border border-kincha bg-kincha/15 px-1.5 text-sumi"
                            : "text-benicha",
                      )}
                    >
                      {row.scorePercent}%
                    </span>
                    <span className="font-mono text-xs text-nezumi tabular-nums">
                      ({row.correct}/{row.total})
                    </span>
                  </div>

                  <Link
                    to={getDetailPath(row)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-shu hover:underline"
                  >
                    <span>Detail</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Full-Width Table (>= md) */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-hai bg-washi text-xs uppercase tracking-wider text-nezumi">
                {table.getHeaderGroups().map((headerGroup) => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <th key={header.id} className="px-4 py-3 font-semibold">
                        {header.isPlaceholder
                          ? null
                          : flexRender(
                              header.column.columnDef.header,
                              header.getContext(),
                            )}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>

              <tbody className="divide-y divide-hai">
                {table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    className="transition-colors hover:bg-washi/60"
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-4 py-3.5">
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hai bg-washi px-4 py-3 text-xs text-nezumi">
            <span className="tabular-nums">
              Halaman <strong className="text-sumi">{pagination.page}</strong>{" "}
              dari{" "}
              <strong className="text-sumi">{pagination.totalPages}</strong>
            </span>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="gap-1"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Sebelumnya</span>
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={page >= pagination.totalPages}
                onClick={() =>
                  setPage((p) => Math.min(pagination.totalPages, p + 1))
                }
                className="gap-1"
              >
                <span>Berikutnya</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
