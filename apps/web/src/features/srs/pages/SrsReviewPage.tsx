import type { SrsGrade } from "@samido/shared";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  BookMarked,
  CheckCircle2,
  Eye,
  Keyboard,
  Layers,
  Settings2,
} from "lucide-react";
import * as React from "react";
import { Link } from "react-router";
import { toast } from "sonner";

import { LoadingState } from "../../../components/common/LoadingState";
import { AudioButton } from "../../../components/japanese/AudioButton";
import { HankoStamp } from "../../../components/japanese/HankoStamp";
import { Badge } from "../../../components/ui/badge";
import { Button } from "../../../components/ui/button";
import { cn } from "../../../lib/utils";
import { queryKeys } from "../../../lib/query-keys";
import { usePreferenceStore } from "../../../stores/preference.store";
import {
  useSrsDue,
  useSubmitSrsReview,
  useUpdateDailyNewCards,
} from "../api/vocab-kanji-srs.api";

const GRADE_BUTTONS: Array<{
  key: string;
  grade: SrsGrade;
  label: string;
  hint: string;
  colorClass: string;
}> = [
  {
    key: "1",
    grade: "again",
    label: "Lupa",
    hint: "Ulang 1 hari",
    colorClass: "border-benicha text-benicha hover:bg-benicha/10",
  },
  {
    key: "2",
    grade: "hard",
    label: "Sulit",
    hint: "Interval pendek",
    colorClass: "border-kincha bg-kincha/10 text-sumi hover:bg-kincha/20",
  },
  {
    key: "3",
    grade: "good",
    label: "Ingat",
    hint: "Jadwal SM-2 normal",
    colorClass: "border-matcha text-matcha hover:bg-matcha/10",
  },
  {
    key: "4",
    grade: "easy",
    label: "Mudah",
    hint: "Interval lebih panjang",
    colorClass: "border-sumi text-sumi hover:bg-sumi/10",
  },
];

export default function SrsReviewPage() {
  const queryClient = useQueryClient();
  const dailyLimit = usePreferenceStore((s) => s.dailyNewCards);
  const dueQuery = useSrsDue();
  const submitReviewMutation = useSubmitSrsReview();
  const updateLimitMutation = useUpdateDailyNewCards();

  const [currentIndex, setCurrentIndex] = React.useState(0);
  const [isFlipped, setIsFlipped] = React.useState(false);
  const [reviewedCount, setReviewedCount] = React.useState(0);
  const [goodOrEasyCount, setGoodOrEasyCount] = React.useState(0);
  const reviewedCountRef = React.useRef(0);

  React.useEffect(() => {
    reviewedCountRef.current = reviewedCount;
  }, [reviewedCount]);

  // Invalidate cache srs.due saat meninggalkan halaman jika ada kartu yang sudah ditinjau (ISS-03 B4)
  React.useEffect(() => {
    return () => {
      if (reviewedCountRef.current > 0) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.srs.due });
      }
    };
  }, [queryClient]);

  const cards = dueQuery.data?.cards ?? [];
  const currentCard = cards[currentIndex] ?? null;

  const handleGrade = React.useCallback(
    async (grade: SrsGrade) => {
      if (!currentCard || !isFlipped || submitReviewMutation.isPending) {
        return;
      }

      try {
        await submitReviewMutation.mutateAsync({
          cardId: currentCard.cardId,
          grade,
        });
        setReviewedCount((c) => c + 1);
        if (grade === "good" || grade === "easy") {
          setGoodOrEasyCount((c) => c + 1);
        }
        setIsFlipped(false);
        setCurrentIndex((idx) => idx + 1);
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : "Gagal menyimpan penilaian SRS."
        );
      }
    },
    [currentCard, isFlipped, submitReviewMutation]
  );

  // Keyboard shortcuts: Space to flip, 1-4 to grade when flipped
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "SELECT"
      ) {
        return;
      }
      if (!currentCard) return;

      if (e.code === "Space" && !isFlipped) {
        e.preventDefault();
        setIsFlipped(true);
        return;
      }

      if (isFlipped && ["1", "2", "3", "4"].includes(e.key)) {
        const matched = GRADE_BUTTONS.find((b) => b.key === e.key);
        if (matched) {
          e.preventDefault();
          void handleGrade(matched.grade);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentCard, isFlipped, handleGrade]);

  const handleDailyLimitChange = async (nextLimit: number) => {
    try {
      await updateLimitMutation.mutateAsync(nextLimit);
      setCurrentIndex(0);
      setIsFlipped(false);
      toast.success(`Batas kartu baru harian diubah menjadi ${nextLimit} kartu/hari.`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal mengubah batas harian."
      );
    }
  };

  if (dueQuery.isLoading) {
    return <LoadingState label="Menyiapkan antrean kartu hafalan SRS..." />;
  }

  if (dueQuery.isError || !dueQuery.data) {
    return (
      <div className="mx-auto max-w-2xl rounded-[6px] border border-benicha bg-kinari p-6 text-sm text-benicha">
        Gagal memuat antrean hafalan SRS.
      </div>
    );
  }

  const remainingInQueue = Math.max(0, cards.length - currentIndex);
  const sessionCompleted = cards.length > 0 && currentIndex >= cards.length;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        to="/dasbor"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-nezumi hover:text-shu"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Kembali ke Dasbor Progres</span>
      </Link>

      {/* Header & Daily New Cards Setting */}
      <header className="flex flex-col justify-between gap-4 border-b border-hai pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-shu">
            Fitur 5 • <span lang="ja">間隔反復学習</span> (SRS SM-2)
          </p>
          <h1 className="mt-1 font-serif text-2xl font-bold text-sumi sm:text-3xl">
            Hafalan Terjadwal Harian
          </h1>
          <p className="mt-1 text-xs text-nezumi">
            Jatuh tempo ulang:{" "}
            <strong className="text-sumi">{dueQuery.data.dueReviewCount}</strong>{" "}
            • Kartu baru hari ini:{" "}
            <strong className="text-sumi">
              {dueQuery.data.newAvailableToday}
            </strong>{" "}
            • Sisa antrean:{" "}
            <strong className="text-shu">{remainingInQueue}</strong>
          </p>
        </div>

        {/* Daily New Cards Limit Selector (5..30) */}
        <div className="flex items-center gap-2 rounded-[6px] border border-hai bg-kinari px-3.5 py-2">
          <Settings2 className="h-4 w-4 text-nezumi" />
          <label
            htmlFor="daily-new-cards-select"
            className="text-xs font-medium text-nezumi"
          >
            Kartu baru/hari:
          </label>
          <select
            id="daily-new-cards-select"
            value={dailyLimit}
            disabled={updateLimitMutation.isPending}
            onChange={(e) => void handleDailyLimitChange(Number(e.target.value))}
            className="rounded-[4px] border border-hai bg-washi px-2 py-1 font-mono text-xs font-bold text-sumi focus:outline-2 focus:outline-shu"
          >
            {[5, 10, 15, 20, 25, 30].map((num) => (
              <option key={num} value={num}>
                {num} kartu
              </option>
            ))}
          </select>
        </div>
      </header>

      {/* State 1: Empty Queue (Nothing due today or no decks added) */}
      {cards.length === 0 ? (
        <div className="space-y-5 rounded-[6px] border border-hai bg-kinari p-8 text-center shadow-paper">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-matcha bg-washi text-matcha">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-serif text-xl font-bold text-sumi">
              Antrean Hafalan Hari Ini Kosong
            </h2>
            <p className="mx-auto max-w-md text-sm text-nezumi">
              Belum ada kartu yang jatuh tempo hari ini. Anda dapat menambahkan
              deck kosakata per bab atau kelompok kanji N5 baru ke dalam jadwal
              hafalan SRS.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link to="/kosakata">
              <Button className="gap-2">
                <BookMarked className="h-4 w-4" />
                <span>Tambah Deck Kosakata (Bab 1–25)</span>
              </Button>
            </Link>
            <Link to="/kanji">
              <Button variant="secondary" className="gap-2">
                <Layers className="h-4 w-4 text-shu" />
                <span>Tambah Deck Kanji N5</span>
              </Button>
            </Link>
          </div>
        </div>
      ) : sessionCompleted ? (
        /* State 2: Session Finished Summary */
        <div className="space-y-6 rounded-[6px] border border-matcha bg-kinari p-8 text-center shadow-paper">
          <div className="flex justify-center">
            <HankoStamp character="完" title="Sesi Hafalan Hari Ini Selesai" />
          </div>
          <div className="space-y-2">
            <h2 className="font-serif text-2xl font-bold text-sumi">
              Sesi Hafalan Hari Ini Selesai!
            </h2>
            <p className="text-sm text-nezumi">
              Anda telah meninjau{" "}
              <strong className="font-mono text-sumi">{reviewedCount}</strong>{" "}
              kartu dengan tingkat ingat ("Ingat" / "Mudah") sebesar{" "}
              <strong className="font-mono text-matcha">
                {reviewedCount > 0
                  ? Math.round((goodOrEasyCount / reviewedCount) * 100)
                  : 100}
                %
              </strong>
              .
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link to="/dasbor">
              <Button>Kembali ke Dasbor →</Button>
            </Link>
            <Link to="/kosakata">
              <Button variant="secondary">Tambah Bab Kosakata Lain</Button>
            </Link>
          </div>
        </div>
      ) : currentCard ? (
        /* State 3: Active Flashcard Review */
        <div className="space-y-5">
          {/* Progress Bar */}
          <div className="h-1.5 w-full overflow-hidden rounded-[2px] border border-hai bg-kinari">
            <div
              className="h-full bg-shu transition-all"
              style={{
                width: `${Math.round(((currentIndex + 1) / cards.length) * 100)}%`,
              }}
            />
          </div>

          {/* Flashcard Surface */}
          <div className="rounded-[6px] border border-hai bg-kinari p-6 shadow-paper sm:p-10">
            <div className="flex items-center justify-between border-b border-hai pb-3">
              <div className="flex items-center gap-2">
                <Badge
                  variant={
                    currentCard.itemType === "kanji"
                      ? "shu"
                      : currentCard.itemType === "thematic"
                        ? "kincha"
                        : "outline"
                  }
                >
                  {currentCard.itemType === "kanji"
                    ? "Kanji N5"
                    : currentCard.itemType === "thematic"
                      ? "Tematik"
                      : "Kosakata"}
                </Badge>
                <Badge variant={currentCard.isNew ? "kincha" : "matcha"}>
                  {currentCard.isNew ? "Kartu Baru" : "Ulangan"}
                </Badge>
              </div>
              <span className="font-mono text-xs text-nezumi">
                Kartu {currentIndex + 1} / {cards.length}
              </span>
            </div>

            {/* Front Side */}
            <div className="my-8 text-center">
              <p
                lang="ja"
                className="font-serif text-5xl font-bold text-sumi sm:text-6xl"
              >
                {currentCard.front.primary}
              </p>
              {isFlipped ? (
                <p
                  lang="ja"
                  className="mt-2 font-serif text-lg text-nezumi"
                >
                  {currentCard.front.secondary}
                </p>
              ) : null}

              <div className="mt-4 flex justify-center">
                <AudioButton
                  text={
                    (currentCard.itemType === "vocab" &&
                      currentCard.front.secondary &&
                      !currentCard.front.secondary.startsWith("Bab")) ||
                    (currentCard.itemType === "thematic" &&
                      /[\u3040-\u30ff]/.test(currentCard.front.secondary))
                      ? currentCard.front.secondary
                      : currentCard.front.primary
                  }
                  label="Putar Pelafalan"
                  size="sm"
                />
              </div>
            </div>

            {/* Back Side or Flip Trigger */}
            {!isFlipped ? (
              <div className="border-t border-hai pt-6 text-center">
                <Button
                  type="button"
                  onClick={() => setIsFlipped(true)}
                  className="w-full gap-2 sm:w-auto"
                >
                  <Eye className="h-4 w-4" />
                  <span>Tampilkan Jawaban (Spasi)</span>
                </Button>
              </div>
            ) : (
              <div className="space-y-6 border-t border-dashed border-hai pt-6">
                <div className="rounded-[6px] border border-hai bg-washi p-5 text-center">
                  <span className="text-[11px] font-semibold uppercase tracking-widest text-nezumi">
                    Arti Bahasa Indonesia
                  </span>
                  <p className="mt-1 font-serif text-2xl font-bold text-sumi">
                    {currentCard.back.meaningId}
                  </p>
                  <p className="mt-2 font-mono text-xs text-shu">
                    {currentCard.back.romaji}
                  </p>
                  {currentCard.back.detail ? (
                    <p className="mt-2 text-xs text-nezumi">
                      {currentCard.back.detail}
                    </p>
                  ) : null}
                </div>

                {/* 4 SM-2 Grade Buttons (1-4) */}
                <div className="space-y-2">
                  <p className="text-center text-xs text-nezumi">
                    Seberapa baik Anda mengingat kartu ini?
                  </p>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {GRADE_BUTTONS.map((btn) => (
                      <button
                        key={btn.grade}
                        type="button"
                        disabled={submitReviewMutation.isPending}
                        onClick={() => void handleGrade(btn.grade)}
                        className={cn(
                          "flex flex-col items-center rounded-[6px] border-2 bg-washi px-3 py-3 text-center transition-all",
                          btn.colorClass
                        )}
                      >
                        <div className="flex items-center gap-1.5">
                          <kbd className="rounded-[2px] border border-current px-1.5 py-0.2 font-mono text-[10px] font-bold">
                            {btn.key}
                          </kbd>
                          <span className="font-serif text-sm font-bold">
                            {btn.label}
                          </span>
                        </div>
                        <span className="mt-1 text-[10px] opacity-80">
                          {btn.hint}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          <p className="flex items-center justify-center gap-2 text-xs text-nezumi">
            <Keyboard className="h-3.5 w-3.5" />
            <span>
              Pintasan keyboard:{" "}
              <kbd className="rounded-[2px] border border-hai bg-kinari px-1.5 py-0.5 font-mono text-sumi">
                Spasi
              </kbd>{" "}
              untuk membalik kartu,{" "}
              <kbd className="rounded-[2px] border border-hai bg-kinari px-1.5 py-0.5 font-mono text-sumi">
                1–4
              </kbd>{" "}
              untuk menilai.
            </span>
          </p>
        </div>
      ) : null}
    </div>
  );
}
