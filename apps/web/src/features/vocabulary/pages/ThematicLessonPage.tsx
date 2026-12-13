import type { ThematicItemDto } from "@samido/shared";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  Layers,
  Plus,
} from "lucide-react";
import * as React from "react";
import { Link, useParams } from "react-router";
import { toast } from "sonner";

import { LoadingState } from "../../../components/common/LoadingState";
import { AudioButton } from "../../../components/japanese/AudioButton";
import { Badge } from "../../../components/ui/badge";
import { Button } from "../../../components/ui/button";
import { cn } from "../../../lib/utils";
import { usePreferenceStore } from "../../../stores/preference.store";
import {
  useAddSrsDeck,
  useThematicLessonDetail,
  useToggleThematicLesson,
} from "../../srs/api/vocab-kanji-srs.api";
import { THEMATIC_GROUP_LABELS } from "../constants/thematic-groups";

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith("**") && token.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-sumi">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith("`") && token.endsWith("`")) {
      const inner = token.slice(1, -1);
      const isJa = /[\u3040-\u30ff\u4e00-\u9fff]/.test(inner);
      return (
        <code
          key={idx}
          lang={isJa ? "ja" : undefined}
          className="rounded-[2px] border border-hai bg-kinari px-1 py-0.5 font-serif text-[0.92em] text-sumi"
        >
          {inner}
        </code>
      );
    }
    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
}

function groupItemsBySubGroup(
  items: ThematicItemDto[],
): Array<{ label: string | null; items: ThematicItemDto[] }> {
  const groups: Array<{ label: string | null; items: ThematicItemDto[] }> = [];
  const indexMap = new Map<string, number>();

  for (const item of items) {
    const key = item.subGroup ?? "__default__";
    const existingIdx = indexMap.get(key);
    const existingGroup =
      existingIdx !== undefined ? groups[existingIdx] : undefined;
    if (existingGroup) {
      existingGroup.items.push(item);
    } else {
      indexMap.set(key, groups.length);
      groups.push({ label: item.subGroup, items: [item] });
    }
  }
  return groups;
}

const MATRIX_COLUMN_LABELS = [
  "2 Lalu",
  "Lalu",
  "Sekarang",
  "Depan",
  "2 Depan",
] as const;

export default function ThematicLessonPage() {
  const { slug } = useParams<{ slug: string }>();
  const showRomaji = usePreferenceStore((s) => s.showRomaji);
  const setShowRomaji = usePreferenceStore((s) => s.setShowRomaji);

  const { data, isLoading, isError } = useThematicLessonDetail(slug ?? null);
  const toggleMutation = useToggleThematicLesson(slug ?? "");
  const addDeckMutation = useAddSrsDeck();

  if (isLoading) {
    return <LoadingState label="Memuat modul pelajaran tematik..." />;
  }

  if (isError || !data) {
    return (
      <div className="space-y-4 rounded-[6px] border border-hai bg-kinari p-6">
        <p className="text-sm text-benicha">
          Modul pelajaran tematik tidak ditemukan.
        </p>
        <Link
          to="/kosakata?tab=tematik"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-shu hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Kembali ke Daftar Pelajaran Tematik</span>
        </Link>
      </div>
    );
  }

  const { lesson, prevLesson, nextLesson } = data;
  const groupedSections = groupItemsBySubGroup(lesson.items);

  const handleToggleCompleted = async () => {
    const nextState = !lesson.isCompleted;
    await toggleMutation.mutateAsync(nextState);
    toast.success(
      nextState
        ? `Modul "${lesson.title}" ditandai selesai!`
        : `Status selesai modul "${lesson.title}" dibatalkan.`,
    );
  };

  const handleAddToSrs = async () => {
    try {
      const res = await addDeckMutation.mutateAsync({
        source: "thematic",
        ref: lesson.slug,
      });
      if (res.addedCount > 0) {
        toast.success(
          `${res.addedCount} kartu dari "${lesson.title}" ditambahkan ke Hafalan SRS!`,
        );
      } else {
        toast.info(
          `Seluruh kartu dari "${lesson.title}" sudah ada di deck SRS Anda.`,
        );
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal menambahkan ke SRS.",
      );
    }
  };

  const isFamilyModule = lesson.slug === "anggota-keluarga";
  const pairColumnTitle = isFamilyModule
    ? "Keluarga Orang Lain (そと)"
    : "Contoh Pemakaian";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hai pb-4">
        <Link
          to="/kosakata?tab=tematik"
          className="inline-flex items-center gap-2 text-xs font-medium text-nezumi hover:text-shu"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Pelajaran Tematik</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setShowRomaji(!showRomaji)}
            className="gap-1.5"
          >
            {showRomaji ? (
              <EyeOff className="h-3.5 w-3.5 text-nezumi" />
            ) : (
              <Eye className="h-3.5 w-3.5 text-shu" />
            )}
            <span>{showRomaji ? "Sembunyikan Romaji" : "Tampilkan Romaji"}</span>
          </Button>

          {lesson.grammarRefChapter !== null ? (
            <Link to={`/tata-bahasa/${lesson.grammarRefChapter}`}>
              <Button variant="secondary" size="sm" className="gap-1.5">
                <BookOpen className="h-3.5 w-3.5 text-shu" />
                <span>Tata Bahasa Bab {lesson.grammarRefChapter}</span>
              </Button>
            </Link>
          ) : null}

          <Link to="/hafalan">
            <Button variant="secondary" size="sm" className="gap-1.5">
              <Layers className="h-3.5 w-3.5 text-shu" />
              <span>Hafalan SRS</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* Editorial Module Header */}
      <header className="space-y-4 rounded-[6px] border border-hai bg-kinari p-6 shadow-paper">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">
                {THEMATIC_GROUP_LABELS[lesson.groupKey]}
              </Badge>
              <Badge variant="shu">{lesson.itemCount} Entri</Badge>
              {lesson.isCompleted ? (
                <Badge variant="matcha">Selesai Dipelajari</Badge>
              ) : null}
            </div>

            <div className="flex flex-wrap items-baseline gap-2.5">
              <h1 className="font-serif text-2xl font-bold text-sumi sm:text-3xl">
                {lesson.title}
              </h1>
              <span
                lang="ja"
                className="font-serif text-xl font-semibold text-shu"
              >
                {lesson.jpTitle}
              </span>
            </div>

            <p className="text-sm leading-relaxed text-nezumi">
              {lesson.summary}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 border-t border-hai pt-4">
          <Button
            type="button"
            variant={lesson.isCompleted ? "secondary" : "default"}
            size="sm"
            onClick={() => void handleToggleCompleted()}
            disabled={toggleMutation.isPending}
            className="gap-1.5"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>
              {lesson.isCompleted
                ? "Sudah Ditandai Selesai"
                : "Tandai Modul Selesai"}
            </span>
          </Button>

          <Button
            type="button"
            variant={lesson.inSrsDeck ? "secondary" : "default"}
            size="sm"
            onClick={() => void handleAddToSrs()}
            disabled={addDeckMutation.isPending}
            className="gap-1.5"
          >
            {lesson.inSrsDeck ? (
              <>
                <Check className="h-4 w-4 text-matcha" />
                <span>Sudah di Deck SRS</span>
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                <span>Tambahkan ke Hafalan SRS</span>
              </>
            )}
          </Button>
        </div>
      </header>

      {/* Guidance & Tips Box */}
      <section className="rounded-[6px] border border-hai border-l-4 border-l-shu bg-washi p-5">
        <div className="flex items-start gap-3">
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-shu"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-shu">
              Pola &amp; Tips Hafal Cepat
            </h2>
            <p className="text-sm leading-relaxed text-sumi">
              {renderInlineMarkdown(lesson.tipMd)}
            </p>
          </div>
        </div>
      </section>

      {/* Module Content by Layout */}
      <div className="space-y-6">
        {groupedSections.map((section, sectionIdx) => {
          const isMatrixRow =
            lesson.layout === "matrix" && section.items.length === 5;

          return (
            <section
              key={section.label ?? sectionIdx}
              className="space-y-3"
            >
              {section.label ? (
                <div className="flex items-center justify-between border-b border-hai pb-2">
                  <h2 className="font-serif text-lg font-bold text-sumi">
                    {section.label}
                  </h2>
                  <span className="font-mono text-[11px] text-nezumi tabular-nums">
                    {section.items.length} entri
                  </span>
                </div>
              ) : null}

              {/* MATRIX LAYOUT (Waktu Relatif 5-Column Timeline) */}
              {isMatrixRow ? (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-5">
                  {section.items.map((item, colIdx) => {
                    const isNow = colIdx === 2;
                    return (
                      <div
                        key={item.id}
                        className={cn(
                          "flex flex-col justify-between rounded-[6px] border p-3.5 transition-colors",
                          isNow
                            ? "border-2 border-shu bg-kinari shadow-paper"
                            : "border-hai bg-kinari/80",
                        )}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-1">
                            <span
                              className={cn(
                                "text-[10px] font-semibold uppercase tracking-wider",
                                isNow ? "text-shu" : "text-nezumi",
                              )}
                            >
                              {MATRIX_COLUMN_LABELS[colIdx]}
                            </span>
                            <AudioButton text={item.kana} size="sm" />
                          </div>

                          {item.kanji ? (
                            <p
                              lang="ja"
                              className="font-serif text-xl font-bold text-sumi"
                            >
                              {item.kanji}
                            </p>
                          ) : null}
                          <p
                            lang="ja"
                            className={cn(
                              "font-serif text-sm",
                              item.kanji
                                ? "text-nezumi"
                                : "text-lg font-bold text-sumi",
                            )}
                          >
                            {item.kana}
                          </p>
                          {showRomaji ? (
                            <p className="font-mono text-[11px] text-shu">
                              {item.romaji}
                            </p>
                          ) : null}
                        </div>

                        <div className="mt-2.5 border-t border-hai pt-2">
                          <p className="text-xs font-medium text-sumi">
                            {item.meaningId}
                          </p>
                          {item.isException ? (
                            <Badge variant="kincha" className="mt-1.5">
                              Pengecualian
                            </Badge>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : lesson.layout === "pair-table" ? (
                /* PAIR-TABLE LAYOUT (Anggota Keluarga / Warna) */
                <div className="overflow-hidden rounded-[6px] border border-hai bg-kinari">
                  <div className="hidden grid-cols-12 gap-3 border-b border-hai bg-washi px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-nezumi sm:grid">
                    <div className="col-span-4">
                      {isFamilyModule ? "Keluarga Sendiri (うち)" : "Kosakata"}
                    </div>
                    <div className="col-span-3">Arti</div>
                    <div className="col-span-4">{pairColumnTitle}</div>
                    <div className="col-span-1 text-right">Audio</div>
                  </div>
                  <div className="divide-y divide-hai">
                    {section.items.map((item) => (
                      <div
                        key={item.id}
                        className="grid grid-cols-1 gap-2 px-4 py-3.5 sm:grid-cols-12 sm:items-center sm:gap-3"
                      >
                        <div className="sm:col-span-4">
                          <div className="flex flex-wrap items-baseline gap-2">
                            {item.kanji ? (
                              <span
                                lang="ja"
                                className="font-serif text-lg font-bold text-sumi"
                              >
                                {item.kanji}
                              </span>
                            ) : null}
                            <span
                              lang="ja"
                              className={cn(
                                "font-serif",
                                item.kanji
                                  ? "text-sm text-nezumi"
                                  : "text-lg font-bold text-sumi",
                              )}
                            >
                              {item.kana}
                            </span>
                          </div>
                          {showRomaji ? (
                            <p className="mt-0.5 font-mono text-xs text-shu">
                              {item.romaji}
                            </p>
                          ) : null}
                        </div>

                        <div className="sm:col-span-3">
                          <p className="text-sm font-semibold text-sumi">
                            {item.meaningId}
                          </p>
                          {item.isException ? (
                            <Badge variant="kincha" className="mt-1 gap-1">
                              <AlertTriangle className="h-3 w-3" />
                              Pengecualian
                            </Badge>
                          ) : null}
                        </div>

                        <div className="sm:col-span-4">
                          {item.pairPolite ? (
                            <p
                              lang="ja"
                              className="rounded-[4px] border border-hai bg-washi px-2.5 py-1.5 font-serif text-sm text-sumi"
                            >
                              {item.pairPolite}
                            </p>
                          ) : null}
                          {item.noteId ? (
                            <p className="mt-1 text-xs text-nezumi">
                              {item.noteId}
                            </p>
                          ) : null}
                        </div>

                        <div className="flex justify-end sm:col-span-1">
                          <AudioButton text={item.kana} size="sm" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                /* STANDARD LIST LAYOUT */
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {section.items.map((item) => (
                    <div
                      key={item.id}
                      className={cn(
                        "flex items-start justify-between gap-3 rounded-[6px] border p-4 transition-colors",
                        item.isException
                          ? "border-kincha bg-kincha/5"
                          : "border-hai bg-kinari",
                      )}
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-baseline gap-2">
                          {item.kanji ? (
                            <span
                              lang="ja"
                              className="font-serif text-xl font-bold text-sumi"
                            >
                              {item.kanji}
                            </span>
                          ) : null}
                          <span
                            lang="ja"
                            className={cn(
                              "font-serif",
                              item.kanji
                                ? "text-sm text-nezumi"
                                : "text-xl font-bold text-sumi",
                            )}
                          >
                            {item.kana}
                          </span>
                          {item.isException ? (
                            <Badge variant="kincha" className="gap-1">
                              <AlertTriangle className="h-3 w-3" />
                              Pengecualian
                            </Badge>
                          ) : null}
                        </div>

                        {showRomaji ? (
                          <p className="font-mono text-xs text-shu">
                            {item.romaji}
                          </p>
                        ) : null}

                        <p className="text-sm font-semibold text-sumi">
                          {item.meaningId}
                        </p>

                        {item.noteId ? (
                          <p className="text-xs leading-relaxed text-nezumi">
                            {item.noteId}
                          </p>
                        ) : null}
                      </div>

                      <AudioButton text={item.kana} size="sm" />
                    </div>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Prev / Next Module Footer Navigation */}
      <nav
        aria-label="Navigasi antar modul tematik"
        className="flex flex-col justify-between gap-3 border-t border-hai pt-6 sm:flex-row sm:items-center"
      >
        {prevLesson ? (
          <Link
            to={`/kosakata/tematik/${prevLesson.slug}`}
            className="inline-flex items-center gap-2 rounded-[4px] border border-hai bg-kinari px-4 py-2.5 text-xs font-semibold text-sumi no-underline hover:border-sumi"
          >
            <ArrowLeft className="h-4 w-4 text-shu" />
            <span>Sebelumnya: {prevLesson.title}</span>
          </Link>
        ) : (
          <div />
        )}

        {nextLesson ? (
          <Link
            to={`/kosakata/tematik/${nextLesson.slug}`}
            className="inline-flex items-center justify-end gap-2 rounded-[4px] border border-hai bg-kinari px-4 py-2.5 text-xs font-semibold text-sumi no-underline hover:border-sumi"
          >
            <span>Berikutnya: {nextLesson.title}</span>
            <ArrowRight className="h-4 w-4 text-shu" />
          </Link>
        ) : null}
      </nav>
    </div>
  );
}
