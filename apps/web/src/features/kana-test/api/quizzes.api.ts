import type {
  CreateQuizInput,
  CreateQuizResponseData,
  QuizHistoryItemDto,
  QuizHistoryQueryInput,
  QuizHistoryResponseData,
  QuizKind,
  QuizQuestionClientDto,
  QuizSessionResultData,
  SubmitQuizAnswerInput,
  SubmitQuizAnswerResponseData,
} from "@samido/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";

import { queryKeys } from "../../../lib/query-keys";
import {
  computeQuizSessionResult,
  evaluateQuizAnswer,
  generateGrammarQuizQuestions,
  generateKanaQuizQuestions,
  generateRetryQuizQuestions,
  generateVocabularyQuizQuestions,
  stripQuizQuestionSecrets,
} from "../../../lib/quiz-engine";
import {
  loadGrammarQuestionsData,
  loadKanaWordsData,
  loadThematicLessonsData,
  loadVocabularyData,
} from "../../../lib/static-data";
import { useQuizHistoryStore } from "../../../stores/quiz-history.store";

export type {
  CreateQuizInput,
  CreateQuizResponseData,
  QuizHistoryQueryInput,
  QuizHistoryResponseData,
  QuizQuestionClientDto,
  QuizSessionResultData,
  SubmitQuizAnswerInput,
  SubmitQuizAnswerResponseData,
};

export function useCreateQuiz() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (
      input: CreateQuizInput,
    ): Promise<CreateQuizResponseData> => {
      const historyStore = useQuizHistoryStore.getState();

      if ("retryFromSessionId" in input.config) {
        const prevSession = historyStore.getSessionById(
          input.config.retryFromSessionId,
        );
        if (!prevSession) {
          throw new Error("Sesi tes sebelumnya tidak ditemukan.");
        }

        const wrongQuestions = generateRetryQuizQuestions(prevSession);
        const newConfig: Record<string, unknown> = {
          ...prevSession.config,
          retryFromSessionId: prevSession.sessionId,
        };
        const sessionId = historyStore.createSession(
          prevSession.kind,
          newConfig,
          wrongQuestions,
        );

        return {
          sessionId,
          kind: prevSession.kind,
          total: wrongQuestions.length,
          questions: wrongQuestions.map(stripQuizQuestionSecrets),
        };
      }

      if (input.kind === "kana") {
        const words = await loadKanaWordsData();
        const questions = generateKanaQuizQuestions(words, input.config);
        const sessionId = historyStore.createSession(
          "kana",
          input.config as Record<string, unknown>,
          questions,
        );

        return {
          sessionId,
          kind: "kana",
          total: questions.length,
          questions: questions.map(stripQuizQuestionSecrets),
        };
      }

      if (input.kind === "vocabulary") {
        const [vocabItems, thematicLessons] = await Promise.all([
          loadVocabularyData(),
          loadThematicLessonsData(),
        ]);
        const questions = generateVocabularyQuizQuestions(
          vocabItems,
          thematicLessons,
          input.config,
        );
        const sessionId = historyStore.createSession(
          "vocabulary",
          input.config as Record<string, unknown>,
          questions,
        );

        return {
          sessionId,
          kind: "vocabulary",
          total: questions.length,
          questions: questions.map(stripQuizQuestionSecrets),
        };
      }

      const bank = await loadGrammarQuestionsData();
      const questions = generateGrammarQuizQuestions(bank, input.config);
      const sessionId = historyStore.createSession(
        "grammar",
        input.config as Record<string, unknown>,
        questions,
      );

      return {
        sessionId,
        kind: "grammar",
        total: questions.length,
        questions: questions.map(stripQuizQuestionSecrets),
      };
    },
    onSuccess: (data) => {
      queryClient.setQueryData(
        ["quizzes", "session-init", data.sessionId],
        data,
      );
    },
  });
}

export function useSubmitQuizAnswer(sessionId: number) {
  return useMutation({
    mutationFn: async (
      input: SubmitQuizAnswerInput,
    ): Promise<SubmitQuizAnswerResponseData> => {
      const store = useQuizHistoryStore.getState();
      const session = store.getSessionById(sessionId);
      if (!session) {
        throw new Error("Sesi tes tidak ditemukan.");
      }
      if (session.finishedAt !== null) {
        throw new Error("Sesi tes ini sudah selesai.");
      }

      const question = session.questions.find((q) => q.index === input.index);
      if (!question) {
        throw new Error("Indeks soal tidak valid.");
      }

      const isCorrect = evaluateQuizAnswer(
        session.kind,
        question,
        input.answer,
      );

      const recorded = store.recordAnswer(
        sessionId,
        input.index,
        input.answer,
        isCorrect,
      );

      return {
        index: input.index,
        isCorrect: recorded ? recorded.isCorrect : isCorrect,
        correctAnswer: question.correctAnswer,
        explanation: question.explanation,
        lessonChapter: question.lessonChapter,
      };
    },
  });
}

export function useFinishQuiz(sessionId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (): Promise<QuizSessionResultData> => {
      const updated = useQuizHistoryStore.getState().finishSession(sessionId);
      if (!updated) {
        throw new Error("Sesi tes tidak ditemukan.");
      }
      return computeQuizSessionResult(updated);
    },
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.quizzes.detail(sessionId), data);
    },
  });
}

export function useQuizDetail(sessionId: number) {
  return useQuery<QuizSessionResultData>({
    queryKey: queryKeys.quizzes.detail(sessionId),
    queryFn: async () => {
      const session = useQuizHistoryStore.getState().getSessionById(sessionId);
      if (!session) {
        throw new Error("Sesi tes tidak ditemukan.");
      }
      return computeQuizSessionResult(session);
    },
    enabled: Number.isFinite(sessionId) && sessionId > 0,
  });
}

export function useQuizHistory(params: {
  kind?: QuizKind;
  page: number;
  pageSize: 10 | 20 | 50;
  sort: "date_desc" | "date_asc" | "score_desc" | "score_asc";
}) {
  const sessions = useQuizHistoryStore((s) => s.sessions);

  const data = useMemo<QuizHistoryResponseData>(() => {
    const filtered: QuizHistoryItemDto[] = sessions
      .filter((s) => s.finishedAt !== null)
      .filter((s) => (!params.kind ? true : s.kind === params.kind))
      .map((s) => ({
        sessionId: s.sessionId,
        kind: s.kind,
        config: s.config,
        total: s.total,
        correct: s.correct,
        scorePercent: s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0,
        durationSeconds: s.durationSeconds,
        finishedAt: s.finishedAt ?? s.startedAt,
      }));

    filtered.sort((a, b) => {
      const dateA = new Date(a.finishedAt).getTime();
      const dateB = new Date(b.finishedAt).getTime();
      switch (params.sort) {
        case "date_asc":
          return dateA - dateB;
        case "score_desc":
          return b.scorePercent - a.scorePercent || dateB - dateA;
        case "score_asc":
          return a.scorePercent - b.scorePercent || dateB - dateA;
        case "date_desc":
        default:
          return dateB - dateA;
      }
    });

    const totalItems = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / params.pageSize));
    const safePage = Math.min(Math.max(1, params.page), totalPages);
    const start = (safePage - 1) * params.pageSize;
    const items = filtered.slice(start, start + params.pageSize);

    return {
      items,
      pagination: {
        page: safePage,
        pageSize: params.pageSize,
        totalItems,
        totalPages,
      },
    };
  }, [sessions, params.kind, params.page, params.pageSize, params.sort]);

  return {
    data,
    isLoading: false,
    isFetching: false,
    isError: false,
  };
}
