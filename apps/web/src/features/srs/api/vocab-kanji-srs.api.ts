import type {
  AddSrsDeckInput,
  AddSrsDeckResponseData,
  ApiResponse,
  KanjiDetailData,
  KanjiGroup,
  KanjiListData,
  SrsDueResponseData,
  SubmitSrsReviewInput,
  SubmitSrsReviewResponseData,
  UserProfile,
  VocabularyLessonData,
} from "@samido/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiClient } from "../../../lib/api-client";
import { queryKeys } from "../../../lib/query-keys";
import { useAuthStore } from "../../../stores/auth.store";

export type {
  AddSrsDeckInput,
  AddSrsDeckResponseData,
  KanjiDetailData,
  KanjiGroup,
  KanjiListData,
  SrsDueResponseData,
  SubmitSrsReviewInput,
  SubmitSrsReviewResponseData,
  VocabularyLessonData,
};

export function useVocabularyChapter(lesson: number) {
  return useQuery<VocabularyLessonData>({
    queryKey: queryKeys.vocabulary.chapter(lesson),
    queryFn: async () => {
      const res = await apiClient<ApiResponse<VocabularyLessonData>>(
        `/vocabulary?lesson=${lesson}`
      );
      return res.data;
    },
    enabled: Number.isInteger(lesson) && lesson >= 1 && lesson <= 25,
  });
}

export function useKanjiList(group?: KanjiGroup) {
  return useQuery<KanjiListData>({
    queryKey: queryKeys.kanji.list(group),
    queryFn: async () => {
      const search = group ? `?group=${encodeURIComponent(group)}` : "";
      const res = await apiClient<ApiResponse<KanjiListData>>(
        `/kanji${search}`
      );
      return res.data;
    },
  });
}

export function useKanjiDetail(char: string | null) {
  return useQuery<KanjiDetailData>({
    queryKey: queryKeys.kanji.detail(char ?? ""),
    queryFn: async () => {
      const res = await apiClient<ApiResponse<KanjiDetailData>>(
        `/kanji/${encodeURIComponent(char ?? "")}`
      );
      return res.data;
    },
    enabled: Boolean(char),
  });
}

export function useAddSrsDeck() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: AddSrsDeckInput) => {
      const res = await apiClient<ApiResponse<AddSrsDeckResponseData>>(
        "/srs/decks",
        {
          method: "POST",
          body: input,
        }
      );
      return res.data;
    },
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.srs.due });
      if (variables.source === "lesson") {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.vocabulary.chapter(Number(variables.ref)),
        });
      }
      void queryClient.invalidateQueries({
        queryKey: queryKeys.progress.summary,
      });
    },
  });
}

export function useSrsDue() {
  return useQuery<SrsDueResponseData>({
    queryKey: queryKeys.srs.due,
    queryFn: async () => {
      const res = await apiClient<ApiResponse<SrsDueResponseData>>("/srs/due");
      return res.data;
    },
  });
}

export function useSubmitSrsReview() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: SubmitSrsReviewInput) => {
      const res = await apiClient<ApiResponse<SubmitSrsReviewResponseData>>(
        "/srs/reviews",
        {
          method: "POST",
          body: input,
        }
      );
      return res.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.progress.summary,
      });
    },
  });
}

export function useUpdateDailyNewCards() {
  const queryClient = useQueryClient();
  const accessToken = useAuthStore((s) => s.accessToken);
  const setSession = useAuthStore((s) => s.setSession);

  return useMutation({
    mutationFn: async (dailyNewCards: number) => {
      const res = await apiClient<ApiResponse<UserProfile>>(
        "/users/me/settings",
        {
          method: "PATCH",
          body: { dailyNewCards },
        }
      );
      return res.data;
    },
    onSuccess: (updatedUser) => {
      if (accessToken) {
        setSession(accessToken, updatedUser);
      }
      void queryClient.invalidateQueries({ queryKey: queryKeys.srs.due });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.progress.summary,
      });
    },
  });
}
