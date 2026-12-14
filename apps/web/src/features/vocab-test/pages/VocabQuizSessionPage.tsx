import type {
  QuizQuestionClientDto,
  SubmitQuizAnswerResponseData,
} from "@samido/shared";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight, CheckCircle2, XCircle } from "lucide-react";
import * as React from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";

import { LoadingState } from "../../../components/common/LoadingState";
import { AudioButton } from "../../../components/japanese/AudioButton";
import { HankoStamp } from "../../../components/japanese/HankoStamp";
import { Badge } from "../../../components/ui/badge";
import { Button } from "../../../components/ui/button";
import { cn } from "../../../lib/utils";
import {
  type CreateQuizResponseData,
  useFinishQuiz,
  useQuizDetail,
  useSubmitQuizAnswer,
} from "../../kana-test/api/quizzes.api";

function extractKanaForSpeech(text: string): string {
  const parenMatch = /\(([^)]+)\)/.exec(text);
  return parenMatch?.[1] ?? text;
}

export default function VocabQuizSessionPage() {
  const { id } = useParams<{ id: string }>();
  const sessionId = Number(id);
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

  const answeredIndexes = React.useMemo(
    () => detailQuery.data?.answeredIndexes ?? [],
    [detailQuery.data?.answeredIndexes],
  );

  const [stepOffset, setStepOffset] = React.useState(0);
  const [selectedOption, setSelectedOption] = React.useState<string | null>(
    null,
  );
  const [feedback, setFeedback] =
    React.useState<SubmitQuizAnswerResponseData | null>(null);

  const isWrongKind =
    detailQuery.data !== undefined && detailQuery.data.kind !== "vocabulary";

  React.useEffect(() => {
    if (
      detailQuery.data?.finishedAt &&
      detailQuery.data.kind === "vocabulary"
    ) {
      void navigate(`/tes/kosakata/${sessionId}/hasil`, { replace: true });
    }
  }, [detailQuery.data?.finishedAt, detailQuery.data?.kind, navigate, sessionId]);

  const firstUnansweredPos = React.useMemo(() => {
    if (questions.length === 0) return 0;
    const answeredSet = new Set(answeredIndexes);
    const pos = questions.findIndex((q) => !answeredSet.has(q.index));
    return pos === -1 ? questions.length : pos;
  }, [questions, answeredIndexes]);

  const currentIndex = Math.max(firstUnansweredPos, stepOffset);
  const allAnsweredPendingFinish =
    questions.length > 0 && currentIndex >= questions.length && !feedback;
  const currentQuestion = questions[currentIndex] ?? null;

  const handleSubmitOption = React.useCallback(
    async (option: string) => {
      if (!currentQuestion || feedback || submitAnswerMutation.isPending) {
        return;
      }
      setSelectedOption(option);
      try {
        const res = await submitAnswerMutation.mutateAsync({
          index: currentQuestion.index,
          answer: option,
        });
        setFeedback(res);
      } catch (err) {
        setSelectedOption(null);
        toast.error(
          err instanceof Error ? err.message : "Gagal menyimpan jawaban.",
        );
      }
    },
    [currentQuestion, feedback, submitAnswerMutation],
  );

  const handleNextOrFinish = React.useCallback(async () => {
    if (currentIndex + 1 < questions.length) {
      setStepOffset(currentIndex + 1);
      setSelectedOption(null);
      setFeedback(null);
      return;
    }

    try {
      await finishQuizMutation.mutateAsync();
      void navigate(`/tes/kosakata/${sessionId}/hasil`, { replace: true });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal menyelesaikan sesi tes.",
      );
    }
  }, [currentIndex, questions.length, finishQuizMutation, navigate, sessionId]);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!currentQuestion) return;
      if (!feedback && ["1", "2", "3", "4"].includes(e.key)) {
        const idx = Number(e.key) - 1;
        const opt = currentQuestion.options?.[idx];
        if (opt) {
          e.preventDefault();
          void handleSubmitOption(opt);
        }
        return;
      }
      if (feedback && e.key === "Enter") {
        e.preventDefault();
        void handleNextOrFinish();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentQuestion, feedback, handleSubmitOption, handleNextOrFinish]);

  if (detailQuery.isLoading && questions.length === 0) {
    return <LoadingState label="Memuat sesi Tes Kosakata..." />;
  }

  if (isWrongKind || (!detailQuery.isLoading && questions.length === 0)) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 rounded-[6px] border border-hai bg-kinari p-6">
        <p className="text-sm text-benicha">
          Sesi Tes Kosakata tidak ditemukan atau jenis sesi tidak sesuai.
        </p>
        <Link to="/tes?kategori=kosakata">
          <Button size="sm">Kembali ke Pusat Tes</Button>
        </Link>
      </div>
    );
  }

  if (allAnsweredPendingFinish) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 rounded-[6px] border border-hai bg-kinari p-6 text-center shadow-paper">
        <h1 className="font-serif text-xl font-bold text-sumi">
          Seluruh soal telah dijawab!
        </h1>
        <Button
          type="button"
          onClick={() => void handleNextOrFinish()}
          disabled={finishQuizMutation.isPending}
        >
          Lihat Hasil &amp; Evaluasi →
        </Button>
      </div>
    );
  }

  if (!currentQuestion) return null;

  const isPromptJapanese = /[\u3040-\u30ff\u4e00-\u9fff]/.test(
    currentQuestion.prompt,
  );

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between gap-2 text-xs text-nezumi">
        <Badge variant="outline">{currentQuestion.topic}</Badge>
        <span className="font-mono font-semibold text-sumi tabular-nums">
          Soal {currentIndex + 1} / {questions.length}
        </span>
      </div>

      <div className="h-1.5 w-full overflow-hidden rounded-[2px] border border-hai bg-kinari">
        <div
          className="h-full bg-shu transition-all"
          style={{
            width: `${Math.round(((currentIndex + 1) / questions.length) * 100)}%`,
          }}
        />
      </div>

      <div className="space-y-6 rounded-[6px] border border-hai bg-kinari p-5 shadow-paper sm:p-8">
        <div className="space-y-3 border-b border-hai pb-5 text-center">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-nezumi">
            {isPromptJapanese
              ? "Pilih arti Bahasa Indonesia yang tepat"
              : "Pilih kosakata Jepang yang tepat"}
          </span>
          <p
            lang={isPromptJapanese ? "ja" : undefined}
            className="font-serif text-2xl font-bold text-sumi sm:text-3xl"
          >
            {currentQuestion.prompt}
          </p>
          {isPromptJapanese ? (
            <div className="flex justify-center">
              <AudioButton
                text={extractKanaForSpeech(currentQuestion.prompt)}
                label="Dengarkan"
                size="sm"
              />
            </div>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-2.5">
          {(currentQuestion.options ?? []).map((opt, idx) => {
            const isSelected = selectedOption === opt;
            const isCorrectOpt = feedback && opt === feedback.correctAnswer;
            const isWrongSelected =
              feedback && isSelected && !feedback.isCorrect;

            return (
              <button
                key={opt}
                type="button"
                disabled={Boolean(feedback) || submitAnswerMutation.isPending}
                onClick={() => void handleSubmitOption(opt)}
                className={cn(
                  "flex min-h-[48px] w-full items-center gap-3 rounded-[4px] border px-4 py-3 text-left text-sm transition-colors",
                  isCorrectOpt
                    ? "border-2 border-matcha bg-matcha/10 font-semibold text-sumi"
                    : isWrongSelected
                      ? "border-2 border-benicha bg-benicha/10 text-benicha"
                      : isSelected
                        ? "border-2 border-sumi bg-washi"
                        : "border-hai bg-washi text-sumi hover:border-sumi",
                )}
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] border border-hai bg-kinari font-mono text-xs font-bold text-nezumi">
                  {idx + 1}
                </span>
                <span
                  lang={
                    /[\u3040-\u30ff\u4e00-\u9fff]/.test(opt) ? "ja" : undefined
                  }
                  className="font-serif text-base"
                >
                  {opt}
                </span>
              </button>
            );
          })}
        </div>

        {feedback ? (
          <div className="space-y-4 border-t border-dashed border-hai pt-5">
            <div className="flex items-start justify-between gap-3 rounded-[4px] border border-hai bg-washi p-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {feedback.isCorrect ? (
                    <CheckCircle2 className="h-4 w-4 text-matcha" />
                  ) : (
                    <XCircle className="h-4 w-4 text-benicha" />
                  )}
                  <span
                    className={cn(
                      "text-sm font-bold",
                      feedback.isCorrect ? "text-matcha" : "text-benicha",
                    )}
                  >
                    {feedback.isCorrect ? "Benar!" : "Kurang Tepat"}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-sumi">
                  {feedback.explanation}
                </p>
              </div>
              {feedback.isCorrect ? <HankoStamp character="正" /> : null}
            </div>

            <Button
              type="button"
              onClick={() => void handleNextOrFinish()}
              disabled={finishQuizMutation.isPending}
              className="w-full gap-2"
            >
              <span>
                {currentIndex + 1 < questions.length
                  ? "Soal Berikutnya (Enter)"
                  : "Selesai & Lihat Skor (Enter)"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
