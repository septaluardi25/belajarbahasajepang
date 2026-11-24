import type {
  ApiResponse,
  CreateQuizInput,
  CreateQuizResponseData,
  QuizHistoryQueryInput,
  QuizHistoryResponseData,
  QuizQuestionClientDto,
  QuizSessionResultData,
  SubmitQuizAnswerInput,
  SubmitQuizAnswerResponseData,
} from "@samido/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiClient } from "../../../lib/api-client";
import { queryKeys } from "../../../lib/query-keys";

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
    mutationFn: async (input: CreateQuizInput) => {
      const res = await apiClient<ApiResponse<CreateQuizResponseData>>(
        "/quizzes",
        {
          method: "POST",
          body: input,
        }
      );
      return res.data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(
        ["quizzes", "session-init", data.sessionId],
        data
      );
    },
  });
}

export function useSubmitQuizAnswer(sessionId: number) {
  return useMutation({
    mutationFn: async (input: SubmitQuizAnswerInput) => {
      const res = await apiClient<ApiResponse<SubmitQuizAnswerResponseData>>(
        `/quizzes/${sessionId}/answers`,
        {
          method: "POST",
          body: input,
        }
      );
      return res.data;
    },
  });
}

export function useFinishQuiz(sessionId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const res = await apiClient<ApiResponse<QuizSessionResultData>>(
        `/quizzes/${sessionId}/finish`,
        {
          method: "POST",
        }
      );
      return res.data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.quizzes.detail(sessionId), data);
      void queryClient.invalidateQueries({
        queryKey: ["quizzes", "history"],
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.progress.summary,
      });
    },
  });
}

export function useQuizDetail(sessionId: number) {
  return useQuery<QuizSessionResultData>({
    queryKey: queryKeys.quizzes.detail(sessionId),
    queryFn: async () => {
      const res = await apiClient<ApiResponse<QuizSessionResultData>>(
        `/quizzes/${sessionId}`
      );
      return res.data;
    },
    enabled: Number.isFinite(sessionId) && sessionId > 0,
  });
}

export function useQuizHistory(params: {
  kind?: "kana" | "grammar";
  page: number;
  pageSize: 10 | 20 | 50;
  sort: "date_desc" | "date_asc" | "score_desc" | "score_asc";
}) {
  return useQuery<QuizHistoryResponseData>({
    queryKey: queryKeys.quizzes.history({
      kind: params.kind,
      page: params.page,
      pageSize: params.pageSize,
      sort: params.sort,
    }),
    queryFn: async () => {
      const search = new URLSearchParams();
      if (params.kind) search.set("kind", params.kind);
      search.set("page", String(params.page));
      search.set("pageSize", String(params.pageSize));
      search.set("sort", params.sort);

      const res = await apiClient<ApiResponse<QuizHistoryResponseData>>(
        `/quizzes?${search.toString()}`
      );
      return res.data;
    },
  });
}
