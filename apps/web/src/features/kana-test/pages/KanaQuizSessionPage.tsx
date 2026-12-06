import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight, CheckCircle2, Keyboard, XCircle } from "lucide-react";
import * as React from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";

import { LoadingState } from "../../../components/common/LoadingState";
import { AudioButton } from "../../../components/japanese/AudioButton";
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
} from "../api/quizzes.api";

export default function KanaQuizSessionPage() {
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
  const [typedAnswer, setTypedAnswer] = React.useState("");
  const [selectedOption, setSelectedOption] = React.useState<string | null>(
    null
  );
  const [feedback, setFeedback] =
    React.useState<SubmitQuizAnswerResponseData | null>(null);

  const inputRef = React.useRef<HTMLInputElement | null>(null);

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
    detailQuery.data?.kind === "kana" &&
    detailQuery.data.finishedAt === null &&
    questions.length > 0 &&
    firstUnansweredPos === -1;

  const currentQuestion = questions[currentIndex] ?? null;

  // Focus typing input whenever moving to a typing question
  React.useEffect(() => {
    if (currentQuestion?.questionType === "typing" && !feedback) {
      inputRef.current?.focus();
    }
  }, [currentQuestion, feedback]);

  const handleSubmitAnswer = React.useCallback(
    async (answerValue: string) => {
      if (!currentQuestion || feedback || submitAnswerMutation.isPending) {
        return;
      }
      const trimmed = answerValue.trim();
      if (!trimmed) {
        return;
      }

      try {
        setSelectedOption(trimmed);
        const res = await submitAnswerMutation.mutateAsync({
          index: currentQuestion.index,
          answer: trimmed,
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
      setTypedAnswer("");
      setSelectedOption(null);
      setFeedback(null);
      return;
    }

    try {
      await finishQuizMutation.mutateAsync();
      void navigate(`/tes/kana/${sessionId}/hasil`, { replace: true });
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

  // Global keyboard handler: 1-4 for MCQ options, Enter to advance when feedback is shown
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
        currentQuestion.questionType === "mcq" &&
        currentQuestion.options &&
        ["1", "2", "3", "4"].includes(e.key)
      ) {
        const idx = Number(e.key) - 1;
        const chosen = currentQuestion.options[idx];
        if (chosen) {
          e.preventDefault();
          void handleSubmitAnswer(chosen);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentQuestion, feedback, handleNextOrFinish, handleSubmitAnswer]);

  if (!cachedInit && detailQuery.isLoading) {
    return <LoadingState label="Memuat lembar soal tes Kana..." />;
  }

  if (detailQuery.data && detailQuery.data.kind !== "kana") {
    const targetPath = detailQuery.data.finishedAt
      ? `/tes/tata-bahasa/${sessionId}/hasil`
      : `/tes/tata-bahasa/${sessionId}`;
    return (
      <div className="mx-auto max-w-xl rounded-[6px] border border-hai bg-kinari p-6 text-center shadow-paper">
        <p className="font-serif text-lg font-bold text-sumi">
          Sesi #{sessionId} adalah Tes Tata Bahasa, bukan Tes Kana.
        </p>
        <Link
          to={targetPath}
          className="mt-4 inline-flex items-center gap-2 rounded-[4px] bg-shu px-4 py-2 text-xs font-medium text-kinari"
        >
          Buka Sesi Tes Tata Bahasa →
        </Link>
      </div>
    );
  }

  if (detailQuery.data?.finishedAt) {
    return (
      <div className="mx-auto max-w-xl rounded-[6px] border border-hai bg-kinari p-6 text-center shadow-paper">
        <p className="font-serif text-lg font-bold text-sumi">
          Sesi tes ini sudah diselesaikan.
        </p>
        <Link
          to={`/tes/kana/${sessionId}/hasil`}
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
          akhir ke riwayat skor Anda.
        </p>
        <Button
          type="button"
          disabled={finishQuizMutation.isPending}
          onClick={async () => {
            try {
              await finishQuizMutation.mutateAsync();
              void navigate(`/tes/kana/${sessionId}/hasil`, { replace: true });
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
        <Link to="/tes/kana" className="font-semibold underline">
          Buat sesi tes baru
        </Link>
        .
      </div>
    );
  }

  const progressPercent =
    total > 0 ? Math.round(((currentIndex + 1) / total) * 100) : 0;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Top Progress Header */}
      <div className="rounded-[6px] border border-hai bg-kinari p-4">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold uppercase tracking-widest text-nezumi">
            Sesi Tes Kana #{sessionId}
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

      {/* Main Prompt Card */}
      <div className="rounded-[6px] border border-hai bg-kinari p-6 shadow-paper sm:p-8">
        <div className="flex items-center justify-between border-b border-hai pb-3">
          <Badge variant="outline">
            {currentQuestion.questionType === "mcq"
              ? "Pilihan Ganda (Tekan 1–4)"
              : "Ketik Romaji (Tekan Enter)"}
          </Badge>
          <AudioButton text={currentQuestion.prompt} label="Dengarkan" size="sm" />
        </div>

        {/* Word Prompt Display */}
        <div className="my-8 flex flex-col items-center justify-center rounded-[6px] border border-hai bg-washi px-6 py-10 text-center">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-nezumi">
            Bagaimana cara membaca kata ini?
          </span>
          <p
            lang="ja"
            className="mt-3 select-none font-serif text-5xl font-bold tracking-wider text-sumi sm:text-6xl"
          >
            {currentQuestion.prompt}
          </p>
        </div>

        {/* Answer Input Area */}
        {currentQuestion.questionType === "mcq" && currentQuestion.options ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {currentQuestion.options.map((opt, idx) => {
              const isChosen = selectedOption === opt;
              const isCorrectOption =
                feedback &&
                opt.toLowerCase() === feedback.correctAnswer.toLowerCase();
              const isWrongChosen =
                feedback && isChosen && !feedback.isCorrect;

              return (
                <button
                  key={`${opt}-${idx}`}
                  type="button"
                  disabled={Boolean(feedback) || submitAnswerMutation.isPending}
                  onClick={() => void handleSubmitAnswer(opt)}
                  className={cn(
                    "flex items-center justify-between rounded-[6px] border px-4 py-3.5 text-left transition-all focus-visible:outline-2 focus-visible:outline-shu",
                    isCorrectOption
                      ? "border-2 border-matcha bg-matcha/10 text-sumi"
                      : isWrongChosen
                        ? "border-2 border-benicha bg-benicha/10 text-benicha"
                        : isChosen
                          ? "border-2 border-shu bg-washi"
                          : "border-hai bg-washi/70 hover:border-sumi hover:bg-washi"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <kbd className="flex h-6 w-6 items-center justify-center rounded-[2px] border border-hai bg-kinari font-mono text-xs font-bold text-nezumi">
                      {idx + 1}
                    </kbd>
                    <span className="font-mono text-base font-semibold text-sumi">
                      {opt}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (feedback) {
                void handleNextOrFinish();
              } else {
                void handleSubmitAnswer(typedAnswer);
              }
            }}
            className="space-y-3"
          >
            <div className="flex flex-col gap-3 sm:flex-row">
              <Input
                ref={inputRef}
                type="text"
                value={typedAnswer}
                onChange={(e) => setTypedAnswer(e.target.value)}
                disabled={Boolean(feedback) || submitAnswerMutation.isPending}
                placeholder="Ketik bacaan romaji (mis. sakura, shinbun, koohii)..."
                autoCapitalize="none"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                className="flex-1 font-mono text-base"
              />
              {!feedback ? (
                <Button
                  type="submit"
                  disabled={
                    !typedAnswer.trim() || submitAnswerMutation.isPending
                  }
                >
                  {submitAnswerMutation.isPending
                    ? "Memeriksa..."
                    : "Jawab (Enter)"}
                </Button>
              ) : null}
            </div>
            <p className="flex items-center gap-1.5 text-xs text-nezumi">
              <Keyboard className="h-3.5 w-3.5" />
              <span>
                Menerima ejaan Hepburn & Kunrei-shiki (shi/si, tsu/tu, chi/ti,
                shimbun/shinbun, koohii/kouhii).
              </span>
            </p>
          </form>
        )}

        {/* Direct Feedback Panel (HankoStamp 正 on correct, explanation on wrong) */}
        {feedback ? (
          <div
            role="status"
            aria-live="polite"
            className={cn(
              "mt-6 flex flex-col justify-between gap-4 rounded-[6px] border p-4 sm:flex-row sm:items-center",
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

              <div>
                <div className="flex items-center gap-2">
                  {feedback.isCorrect ? (
                    <span className="inline-flex items-center gap-1 text-sm font-bold text-matcha">
                      <CheckCircle2 className="h-4 w-4" />
                      Jawaban Tepat!
                    </span>
                  ) : (
                    <span className="text-sm font-bold text-benicha">
                      Kurang Tepat — Bacaan yang benar:{" "}
                      <strong className="font-mono underline">
                        {feedback.correctAnswer}
                      </strong>
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-sumi">{feedback.explanation}</p>
              </div>
            </div>

            <Button
              type="button"
              onClick={() => void handleNextOrFinish()}
              disabled={finishQuizMutation.isPending}
              className="shrink-0 gap-1.5"
            >
              <span>
                {currentIndex + 1 < questions.length
                  ? "Soal Berikutnya (Enter)"
                  : finishQuizMutation.isPending
                    ? "Menyimpan Skor..."
                    : "Lihat Hasil Akhir (Enter)"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
