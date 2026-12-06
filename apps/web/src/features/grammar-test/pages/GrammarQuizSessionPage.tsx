import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  RotateCcw,
  XCircle,
} from "lucide-react";
import * as React from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import * as wanakana from "wanakana";

import { LoadingState } from "../../../components/common/LoadingState";
import { FuriganaText } from "../../../components/japanese/FuriganaText";
import { HankoStamp } from "../../../components/japanese/HankoStamp";
import { Badge } from "../../../components/ui/badge";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import { cn } from "../../../lib/utils";
import {
  type CreateQuizResponseData,
  type QuizQuestionClientDto,
  type SubmitQuizAnswerResponseData,
  useFinishQuiz,
  useQuizDetail,
  useSubmitQuizAnswer,
} from "../../kana-test/api/quizzes.api";

const QUESTION_TYPE_LABELS: Record<string, string> = {
  particle: "Pilih Partikel (Tekan 1–4)",
  mcq: "Pilihan Ganda (Tekan 1–4)",
  conjugation: "Konjugasi Live Hiragana (Ketik + Enter)",
  reorder: "Susun Kalimat S-O-P (Ketuk / 1–9, Backspace, Enter)",
};

export default function GrammarQuizSessionPage() {
  const { id: rawId } = useParams<{ id: string }>();
  const sessionId = Number(rawId);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const cachedInit = queryClient.getQueryData<CreateQuizResponseData>([
    "quizzes",
    "session-init",
    sessionId,
  ]);

  const detailQuery = useQuizDetail(sessionId);
  const submitAnswerMutation = useSubmitQuizAnswer(sessionId);
  const finishQuizMutation = useFinishQuiz(sessionId);

  const questions: QuizQuestionClientDto[] = React.useMemo(
    () => cachedInit?.questions ?? detailQuery.data?.questions ?? [],
    [cachedInit?.questions, detailQuery.data?.questions],
  );
  const total = cachedInit?.total ?? detailQuery.data?.total ?? questions.length;

  const [manualIndex, setManualIndex] = React.useState<number | null>(null);
  const [selectedOption, setSelectedOption] = React.useState<string | null>(
    null
  );
  const [conjugationInput, setConjugationInput] = React.useState("");
  // For reorder: array of chip indexes from question.options
  const [selectedChipIndexes, setSelectedChipIndexes] = React.useState<
    number[]
  >([]);
  const [feedback, setFeedback] =
    React.useState<SubmitQuizAnswerResponseData | null>(null);

  const conjugationInputRef = React.useRef<HTMLInputElement | null>(null);

  const firstUnansweredPos = React.useMemo(() => {
    const answeredSet = new Set(detailQuery.data?.answeredIndexes ?? []);
    return questions.findIndex((q) => !answeredSet.has(q.index));
  }, [detailQuery.data?.answeredIndexes, questions]);

  const currentIndex =
    manualIndex !== null
      ? manualIndex
      : firstUnansweredPos >= 0
        ? firstUnansweredPos
        : 0;

  const allAnsweredPendingFinish =
    !feedback &&
    manualIndex === null &&
    detailQuery.data?.kind === "grammar" &&
    detailQuery.data.finishedAt === null &&
    questions.length > 0 &&
    firstUnansweredPos === -1;

  const currentQuestion = questions[currentIndex] ?? null;

  // Bind wanakana live Hiragana conversion when on a conjugation question
  React.useEffect(() => {
    const el = conjugationInputRef.current;
    if (currentQuestion?.questionType === "conjugation" && el && !feedback) {
      el.focus();
    }
  }, [currentQuestion, feedback]);

  const handleConjugationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    const converted = wanakana.toHiragana(raw, { IMEMode: true });
    setConjugationInput(converted);
  };

  const handleSubmitAnswer = React.useCallback(
    async (answerValue: string) => {
      if (!currentQuestion || feedback || submitAnswerMutation.isPending) {
        return;
      }
      // Finalize any trailing 'n' in conjugation live IME before submit
      const finalValue =
        currentQuestion.questionType === "conjugation"
          ? wanakana.toHiragana(answerValue.trim())
          : answerValue.trim();

      if (!finalValue) {
        return;
      }

      try {
        setSelectedOption(finalValue);
        const res = await submitAnswerMutation.mutateAsync({
          index: currentQuestion.index,
          answer: finalValue,
        });
        setFeedback(res);
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : "Gagal memeriksa jawaban."
        );
      }
    },
    [currentQuestion, feedback, submitAnswerMutation]
  );

  const handleNextOrFinish = React.useCallback(async () => {
    if (!feedback || finishQuizMutation.isPending) {
      return;
    }

    if (currentIndex + 1 < questions.length) {
      setManualIndex(currentIndex + 1);
      setSelectedOption(null);
      setConjugationInput("");
      setSelectedChipIndexes([]);
      setFeedback(null);
      return;
    }

    try {
      await finishQuizMutation.mutateAsync();
      void navigate(`/tes/tata-bahasa/${sessionId}/hasil`, { replace: true });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal menyelesaikan sesi tes."
      );
    }
  }, [
    currentIndex,
    feedback,
    finishQuizMutation,
    navigate,
    questions.length,
    sessionId,
  ]);

  // Global keyboard shortcuts: 1-4 for particle/mcq, 1-9/Backspace/Enter for reorder, Enter to advance on feedback
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!currentQuestion) return;

      if (feedback) {
        if (e.key === "Enter") {
          e.preventDefault();
          void handleNextOrFinish();
        }
        return;
      }

      if (
        (currentQuestion.questionType === "particle" ||
          currentQuestion.questionType === "mcq") &&
        currentQuestion.options &&
        ["1", "2", "3", "4"].includes(e.key)
      ) {
        const idx = Number(e.key) - 1;
        const chosen = currentQuestion.options[idx];
        if (chosen) {
          e.preventDefault();
          void handleSubmitAnswer(chosen);
        }
        return;
      }

      if (
        currentQuestion.questionType === "reorder" &&
        currentQuestion.options
      ) {
        if (e.key === "Backspace") {
          if (selectedChipIndexes.length > 0) {
            e.preventDefault();
            setSelectedChipIndexes((prev) => prev.slice(0, -1));
          }
          return;
        }
        if (e.key === "Enter") {
          if (
            selectedChipIndexes.length === currentQuestion.options.length &&
            selectedChipIndexes.length > 0
          ) {
            e.preventDefault();
            const assembled = selectedChipIndexes
              .map((i) => currentQuestion.options?.[i] ?? "")
              .join("");
            void handleSubmitAnswer(assembled);
          }
          return;
        }
        if (/^[1-9]$/.test(e.key)) {
          const idx = Number(e.key) - 1;
          if (
            idx < currentQuestion.options.length &&
            !selectedChipIndexes.includes(idx)
          ) {
            e.preventDefault();
            setSelectedChipIndexes((prev) => [...prev, idx]);
          }
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    currentQuestion,
    feedback,
    handleNextOrFinish,
    handleSubmitAnswer,
    selectedChipIndexes,
  ]);

  if (!cachedInit && detailQuery.isLoading) {
    return <LoadingState label="Memuat lembar soal Tata Bahasa..." />;
  }

  if (detailQuery.data && detailQuery.data.kind !== "grammar") {
    const targetPath = detailQuery.data.finishedAt
      ? `/tes/kana/${sessionId}/hasil`
      : `/tes/kana/${sessionId}`;
    return (
      <div className="mx-auto max-w-xl rounded-[6px] border border-hai bg-kinari p-6 text-center shadow-paper">
        <p className="font-serif text-lg font-bold text-sumi">
          Sesi #{sessionId} adalah Tes Kana, bukan Tes Tata Bahasa.
        </p>
        <Link
          to={targetPath}
          className="mt-4 inline-flex items-center gap-2 rounded-[4px] bg-shu px-4 py-2 text-xs font-medium text-kinari"
        >
          Buka Sesi Tes Kana →
        </Link>
      </div>
    );
  }

  if (detailQuery.data?.finishedAt) {
    return (
      <div className="mx-auto max-w-xl rounded-[6px] border border-hai bg-kinari p-6 text-center shadow-paper">
        <p className="font-serif text-lg font-bold text-sumi">
          Sesi tes tata bahasa ini sudah diselesaikan.
        </p>
        <Link
          to={`/tes/tata-bahasa/${sessionId}/hasil`}
          className="mt-4 inline-flex items-center gap-2 rounded-[4px] bg-shu px-4 py-2 text-xs font-medium text-kinari"
        >
          Lihat Hasil Evaluasi →
        </Link>
      </div>
    );
  }

  if (allAnsweredPendingFinish) {
    return (
      <div className="mx-auto max-w-xl space-y-4 rounded-[6px] border border-hai bg-kinari p-6 text-center shadow-paper">
        <p className="font-serif text-lg font-bold text-sumi">
          Seluruh soal pada sesi #{sessionId} sudah terjawab.
        </p>
        <p className="text-xs text-nezumi">
          Klik tombol di bawah ini untuk menyelesaikan sesi dan menyimpan hasil
          evaluasi ke riwayat skor Anda.
        </p>
        <Button
          type="button"
          disabled={finishQuizMutation.isPending}
          onClick={async () => {
            try {
              await finishQuizMutation.mutateAsync();
              void navigate(`/tes/tata-bahasa/${sessionId}/hasil`, {
                replace: true,
              });
            } catch (err) {
              toast.error(
                err instanceof Error
                  ? err.message
                  : "Gagal menyelesaikan sesi tes.",
              );
            }
          }}
        >
          {finishQuizMutation.isPending
            ? "Menyimpan Skor..."
            : "Selesaikan & Lihat Hasil →"}
        </Button>
      </div>
    );
  }

  if (!currentQuestion) {
    return (
      <div className="mx-auto max-w-xl rounded-[6px] border border-benicha bg-kinari p-6 text-sm text-benicha">
        Lembar soal tidak ditemukan.{" "}
        <Link to="/tes/tata-bahasa" className="font-semibold underline">
          Buat sesi tes baru
        </Link>
        .
      </div>
    );
  }

  const progressPercent =
    total > 0 ? Math.round(((currentIndex + 1) / total) * 100) : 0;
  const promptData = currentQuestion.promptData;

  const toggleReorderChip = (chipIdx: number) => {
    if (feedback) return;
    setSelectedChipIndexes((prev) =>
      prev.includes(chipIdx)
        ? prev.filter((idx) => idx !== chipIdx)
        : [...prev, chipIdx]
    );
  };

  const reorderOptions = currentQuestion.options ?? [];
  const assembledReorderSentence = selectedChipIndexes
    .map((idx) => reorderOptions[idx] ?? "")
    .join(" ");

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Progress Bar */}
      <div className="rounded-[6px] border border-hai bg-kinari p-4">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold uppercase tracking-widest text-nezumi">
            Tes Tata Bahasa #{sessionId}
            {currentQuestion.lessonChapter
              ? ` • Bab ${currentQuestion.lessonChapter}`
              : ""}
          </span>
          <span className="font-mono font-bold text-sumi">
            Soal {currentIndex + 1} / {total}
          </span>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-[2px] bg-washi">
          <div
            className="h-full bg-shu transition-all"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Question Card */}
      <div className="rounded-[6px] border border-hai bg-kinari p-5 shadow-paper sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hai pb-3">
          <Badge variant="outline">
            {QUESTION_TYPE_LABELS[currentQuestion.questionType] ??
              currentQuestion.questionType}
          </Badge>
          <Badge variant="shu" className="uppercase">
            {currentQuestion.topic}
          </Badge>
        </div>

        {/* === TYPE 1: PARTICLE === */}
        {currentQuestion.questionType === "particle" &&
        promptData &&
        "sentence" in promptData ? (
          <div className="mt-6 space-y-6">
            <div className="rounded-[6px] border border-hai bg-washi p-6 text-center">
              <span className="text-[11px] font-semibold uppercase tracking-widest text-nezumi">
                Pilih partikel yang tepat untuk melengkapi kalimat:
              </span>
              <p className="mt-3 font-serif text-2xl font-bold leading-relaxed text-sumi sm:text-3xl">
                <FuriganaText text={promptData.sentence} />
              </p>
              <p className="mt-3 text-sm text-nezumi">
                “{promptData.translation_id}”
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {(currentQuestion.options ?? []).map((opt, idx) => {
                const isChosen = selectedOption === opt;
                const isCorrectOpt =
                  feedback && feedback.correctAnswer === opt;
                const isWrongChosen =
                  feedback && isChosen && !feedback.isCorrect;

                return (
                  <button
                    key={`${opt}-${idx}`}
                    type="button"
                    disabled={
                      Boolean(feedback) || submitAnswerMutation.isPending
                    }
                    onClick={() => void handleSubmitAnswer(opt)}
                    className={cn(
                      "flex items-center gap-3 rounded-[6px] border px-4 py-3.5 text-left transition-all focus-visible:outline-2 focus-visible:outline-shu",
                      isCorrectOpt
                        ? "border-2 border-matcha bg-matcha/10"
                        : isWrongChosen
                          ? "border-2 border-benicha bg-benicha/10"
                          : "border-hai bg-washi/70 hover:border-sumi hover:bg-washi"
                    )}
                  >
                    <kbd className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] border border-hai bg-kinari font-mono text-xs font-bold text-nezumi">
                      {idx + 1}
                    </kbd>
                    <span
                      lang="ja"
                      className="font-serif text-xl font-bold text-sumi"
                    >
                      {opt}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* === TYPE 2: MCQ === */}
        {currentQuestion.questionType === "mcq" &&
        promptData &&
        "question" in promptData ? (
          <div className="mt-6 space-y-6">
            <div className="rounded-[6px] border border-hai bg-washi p-5">
              <p className="font-serif text-lg font-bold leading-relaxed text-sumi sm:text-xl">
                <FuriganaText text={promptData.question} />
              </p>
            </div>

            <div className="space-y-2.5">
              {(currentQuestion.options ?? []).map((opt, idx) => {
                const isChosen = selectedOption === opt;
                const isCorrectOpt =
                  feedback && feedback.correctAnswer === opt;
                const isWrongChosen =
                  feedback && isChosen && !feedback.isCorrect;

                return (
                  <button
                    key={`${opt}-${idx}`}
                    type="button"
                    disabled={
                      Boolean(feedback) || submitAnswerMutation.isPending
                    }
                    onClick={() => void handleSubmitAnswer(opt)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-[6px] border px-4 py-3.5 text-left transition-all focus-visible:outline-2 focus-visible:outline-shu",
                      isCorrectOpt
                        ? "border-2 border-matcha bg-matcha/10"
                        : isWrongChosen
                          ? "border-2 border-benicha bg-benicha/10"
                          : "border-hai bg-washi/70 hover:border-sumi hover:bg-washi"
                    )}
                  >
                    <kbd className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] border border-hai bg-kinari font-mono text-xs font-bold text-nezumi">
                      {idx + 1}
                    </kbd>
                    <span className="font-serif text-base font-medium text-sumi">
                      <FuriganaText text={opt} />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* === TYPE 3: CONJUGATION (LIVE WANAKANA) === */}
        {currentQuestion.questionType === "conjugation" &&
        promptData &&
        "baseWord" in promptData ? (
          <div className="mt-6 space-y-6">
            <div className="rounded-[6px] border border-hai bg-washi p-6 text-center">
              <div className="flex items-center justify-center gap-2">
                <Badge variant="kincha">{promptData.wordGroup}</Badge>
                <span className="text-xs text-nezumi">
                  Arti: <strong className="text-sumi">{promptData.hint_id}</strong>
                </span>
              </div>
              <p className="mt-3 font-serif text-3xl font-bold text-sumi sm:text-4xl">
                <FuriganaText text={promptData.baseWord} />
              </p>
              <div className="mt-4 inline-block rounded-[4px] border border-shu/40 bg-shu/10 px-3 py-1 text-xs font-bold text-shu">
                Ubahlah ke: {promptData.targetForm}
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (feedback) {
                  void handleNextOrFinish();
                } else {
                  void handleSubmitAnswer(conjugationInput);
                }
              }}
              className="space-y-3"
            >
              <div className="flex flex-col gap-3 sm:flex-row">
                <Input
                  ref={conjugationInputRef}
                  type="text"
                  lang="ja"
                  value={conjugationInput}
                  onChange={handleConjugationChange}
                  disabled={Boolean(feedback) || submitAnswerMutation.isPending}
                  placeholder="Ketik romaji (mis. okimashita → おきました)..."
                  autoCapitalize="none"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  className="flex-1 font-serif text-lg"
                />
                {!feedback ? (
                  <Button
                    type="submit"
                    disabled={
                      !conjugationInput.trim() || submitAnswerMutation.isPending
                    }
                  >
                    {submitAnswerMutation.isPending
                      ? "Memeriksa..."
                      : "Periksa (Enter)"}
                  </Button>
                ) : null}
              </div>
              <p className="text-xs text-nezumi">
                Mode <strong>Live Hiragana</strong> aktif: ketikkan huruf romaji
                seperti <code className="font-mono">tabemasen</code> dan teks
                otomatis berubah menjadi <span lang="ja">たべません</span>.
              </p>
            </form>
          </div>
        ) : null}

        {/* === TYPE 4: REORDER (SUSUN KALIMAT S-O-P) === */}
        {currentQuestion.questionType === "reorder" &&
        promptData &&
        "instruction_id" in promptData ? (
          <div className="mt-6 space-y-5">
            <div className="rounded-[6px] border border-hai bg-washi p-5">
              <span className="text-xs font-semibold uppercase tracking-widest text-nezumi">
                {promptData.instruction_id}
              </span>
              <p className="mt-1.5 font-serif text-lg font-bold text-sumi">
                “{promptData.translation_id}”
              </p>
            </div>

            {/* Answer Tray */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-widest text-nezumi">
                  Susunan Kalimat S-O-P Anda (ketuk chip untuk melepas):
                </span>
                {selectedChipIndexes.length > 0 && !feedback ? (
                  <button
                    type="button"
                    onClick={() => setSelectedChipIndexes([])}
                    className="inline-flex items-center gap-1 text-xs font-medium text-shu hover:underline"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset
                  </button>
                ) : null}
              </div>

              <div className="flex min-h-[64px] flex-wrap items-center gap-2 rounded-[6px] border-2 border-dashed border-hai bg-washi p-3">
                {selectedChipIndexes.length === 0 ? (
                  <span className="text-xs italic text-nezumi">
                    Ketuk potongan kata di bawah ini sesuai urutan Jepang (S-O-P)...
                  </span>
                ) : (
                  selectedChipIndexes.map((chipIdx, pos) => (
                    <button
                      key={`selected-${chipIdx}-${pos}`}
                      type="button"
                      disabled={Boolean(feedback)}
                      onClick={() => toggleReorderChip(chipIdx)}
                      className="rounded-[4px] border border-shu bg-kinari px-3 py-2 font-serif text-base font-medium text-sumi shadow-paper transition-colors hover:bg-shu/10"
                    >
                      <FuriganaText text={reorderOptions[chipIdx] ?? ""} />
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* Chip Pool */}
            <div className="space-y-2">
              <span className="text-xs font-semibold uppercase tracking-widest text-nezumi">
                Potongan Kata Tersedia:
              </span>
              <div className="flex flex-wrap gap-2.5">
                {reorderOptions.map((chip, idx) => {
                  const used = selectedChipIndexes.includes(idx);
                  return (
                    <button
                      key={`pool-${idx}`}
                      type="button"
                      disabled={used || Boolean(feedback)}
                      onClick={() => toggleReorderChip(idx)}
                      className={cn(
                        "rounded-[4px] border px-3.5 py-2 font-serif text-base font-medium transition-all",
                        used
                          ? "border-dashed border-hai bg-washi/40 text-hai"
                          : "border-hai bg-kinari text-sumi shadow-paper hover:border-shu hover:text-shu"
                      )}
                    >
                      <FuriganaText text={chip} />
                    </button>
                  );
                })}
              </div>
            </div>

            {!feedback ? (
              <div className="pt-2">
                <Button
                  type="button"
                  disabled={
                    selectedChipIndexes.length !== reorderOptions.length ||
                    submitAnswerMutation.isPending
                  }
                  onClick={() => void handleSubmitAnswer(assembledReorderSentence)}
                  className="w-full sm:w-auto"
                >
                  {submitAnswerMutation.isPending
                    ? "Memeriksa Susunan..."
                    : "Periksa Susunan Kalimat"}
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* === DIRECT FEEDBACK & EXPLANATION PANEL === */}
        {feedback ? (
          <div
            role="status"
            aria-live="polite"
            className={cn(
              "mt-6 space-y-4 rounded-[6px] border p-4 sm:p-5",
              feedback.isCorrect
                ? "border-matcha bg-washi"
                : "border-benicha bg-washi"
            )}
          >
            <div className="flex items-start gap-3.5">
              {feedback.isCorrect ? (
                <HankoStamp character="正" title="Jawaban Benar" />
              ) : (
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px] border border-benicha bg-benicha/10 text-benicha">
                  <XCircle className="h-5 w-5" />
                </div>
              )}

              <div className="flex-1 space-y-1.5">
                {feedback.isCorrect ? (
                  <p className="inline-flex items-center gap-1.5 text-sm font-bold text-matcha">
                    <CheckCircle2 className="h-4 w-4" />
                    Jawaban Tepat!
                  </p>
                ) : (
                  <p className="text-sm font-bold text-benicha">
                    Kurang Tepat — Jawaban yang benar:{" "}
                    <span className="font-serif text-base text-sumi underline">
                      <FuriganaText text={feedback.correctAnswer} />
                    </span>
                  </p>
                )}

                <p className="text-xs leading-relaxed text-sumi">
                  <FuriganaText text={feedback.explanation} />
                </p>

                {feedback.lessonChapter ? (
                  <Link
                    to={`/tata-bahasa/${feedback.lessonChapter}`}
                    className="inline-flex items-center gap-1.5 pt-1 text-xs font-semibold text-shu hover:underline"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>
                      Pelajari kembali materi di Bab {feedback.lessonChapter} →
                    </span>
                  </Link>
                ) : null}
              </div>
            </div>

            <div className="flex justify-end border-t border-hai pt-3">
              <Button
                type="button"
                onClick={() => void handleNextOrFinish()}
                disabled={finishQuizMutation.isPending}
                className="gap-1.5"
              >
                <span>
                  {currentIndex + 1 < questions.length
                    ? "Soal Berikutnya (Enter)"
                    : finishQuizMutation.isPending
                      ? "Menyimpan Skor..."
                      : "Selesaikan & Lihat Hasil (Enter)"}
                </span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
