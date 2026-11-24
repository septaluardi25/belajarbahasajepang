import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import type { QuizHistoryItemDto } from "@samido/shared";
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
  if (cfg.scope === "chapters" && Array.isArray(cfg.chapters)) {
    return `Bab ${(cfg.chapters as number[]).join(", ")}`;
  }
  return `Topik: ${String(cfg.topic ?? "Umum")}`;
}

export default function QuizHistoryPage() {
  const [kindFilter, setKindFilter] = React.useState<
    "all" | "kana" | "grammar"
  >("all");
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
            {new Date(info.getValue()).toLocaleString("id-ID", {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </span>
        ),
      }),
      columnHelper.accessor("kind", {
        header: "Jenis Tes",
        cell: (info) => {
          const val = info.getValue();
          return (
            <Badge variant={val === "kana" ? "shu" : "outline"}>
              {val === "kana" ? "Tes Kana" : "Tes Tata Bahasa"}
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
                  "font-mono text-sm font-bold",
                  row.scorePercent >= 80
                    ? "text-matcha"
                    : row.scorePercent >= 60
                      ? "rounded-[2px] border border-kincha bg-kincha/15 px-1.5 text-sumi"
                      : "text-benicha"
                )}
              >
                {row.scorePercent}%
              </span>
              <span className="font-mono text-xs text-nezumi">
                ({row.correct}/{row.total})
              </span>
            </div>
          );
        },
      }),
      columnHelper.accessor("durationSeconds", {
        header: "Durasi",
        cell: (info) => (
          <span className="font-mono text-xs text-nezumi">
            {formatDurationShort(info.getValue())}
          </span>
        ),
      }),
      columnHelper.display({
        id: "actions",
        header: "Evaluasi",
        cell: (info) => {
          const row = info.row.original;
          const detailPath =
            row.kind === "kana"
              ? `/tes/kana/${row.sessionId}/hasil`
              : `/tes/tata-bahasa/${row.sessionId}/hasil`;
          return (
            <Link
              to={detailPath}
              className="inline-flex items-center gap-1 text-xs font-semibold text-shu hover:underline"
            >
              <span>Detail</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          );
        },
      }),
    ],
    []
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
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 border-b border-hai pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-shu">
            Arsip Latihan • <span lang="ja">学習履歴</span>
          </p>
          <h1 className="mt-1 font-serif text-2xl font-bold text-sumi sm:text-3xl">
            Riwayat Skor & Evaluasi Tes
          </h1>
          <p className="mt-1 text-sm text-nezumi">
            Pantau perkembangan akurasi membaca Kana dan pemahaman Tata Bahasa
            N5 Anda dari waktu ke waktu.
          </p>
        </div>

        <Link to="/tes/kana">
          <Button size="sm">Mulai Tes Kana Baru →</Button>
        </Link>
      </header>

      {/* Filter & Sort Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[6px] border border-hai bg-kinari p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-widest text-nezumi">
            Filter Jenis:
          </span>
          {(
            [
              { key: "all", label: "Semua Tes" },
              { key: "kana", label: "Tes Kana" },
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
                "rounded-[4px] border px-3 py-1.5 text-xs font-medium transition-colors",
                kindFilter === tab.key
                  ? "border-shu bg-shu text-kinari"
                  : "border-hai bg-washi text-sumi hover:border-sumi"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-nezumi">
            <span>Urutkan:</span>
            <select
              value={sort}
              onChange={(e) => {
                setSort(
                  e.target.value as
                    | "date_desc"
                    | "date_asc"
                    | "score_desc"
                    | "score_asc"
                );
                setPage(1);
              }}
              className="rounded-[4px] border border-hai bg-washi px-2.5 py-1.5 text-xs font-medium text-sumi focus:outline-2 focus:outline-shu"
            >
              <option value="date_desc">Tanggal Terbaru</option>
              <option value="date_asc">Tanggal Terlama</option>
              <option value="score_desc">Skor Tertinggi</option>
              <option value="score_asc">Skor Terendah</option>
            </select>
          </label>

          <label className="flex items-center gap-2 text-xs text-nezumi">
            <span>Per halaman:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value) as 10 | 20 | 50);
                setPage(1);
              }}
              className="rounded-[4px] border border-hai bg-washi px-2.5 py-1.5 text-xs font-medium text-sumi focus:outline-2 focus:outline-shu"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </label>
        </div>
      </div>

      {/* Table Content */}
      {historyQuery.isLoading ? (
        <LoadingState label="Memuat riwayat sesi tes..." />
      ) : (
        <div className="overflow-hidden rounded-[6px] border border-hai bg-kinari shadow-paper">
          <div className="overflow-x-auto">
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
                              header.getContext()
                            )}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>

              <tbody className="divide-y divide-hai">
                {table.getRowModel().rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={columns.length}
                      className="px-4 py-10 text-center text-sm text-nezumi"
                    >
                      Belum ada riwayat sesi tes yang diselesaikan.
                    </td>
                  </tr>
                ) : (
                  table.getRowModel().rows.map((row) => (
                    <tr
                      key={row.id}
                      className="transition-colors hover:bg-washi/60"
                    >
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id} className="px-4 py-3.5">
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext()
                          )}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hai bg-washi px-4 py-3 text-xs text-nezumi">
            <span>
              Total <strong className="text-sumi">{pagination.totalItems}</strong>{" "}
              sesi selesai • Halaman{" "}
              <strong className="text-sumi">{pagination.page}</strong> dari{" "}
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
    </div>
  );
}
