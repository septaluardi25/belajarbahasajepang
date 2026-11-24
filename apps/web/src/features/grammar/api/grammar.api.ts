import type {
  ApiResponse,
  GrammarLessonDetailData,
  GrammarLessonSummaryDto,
  GrammarLessonsListData,
  GrammarPointDto,
  GrammarTopic,
  UpdateProgressData,
  UserProfile,
} from "@samido/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiClient } from "../../../lib/api-client";
import { queryKeys } from "../../../lib/query-keys";
import { useAuthStore } from "../../../stores/auth.store";
import { usePreferenceStore } from "../../../stores/preference.store";

export type {
  GrammarLessonDetailData,
  GrammarLessonSummaryDto,
  GrammarLessonsListData,
  GrammarPointDto,
  GrammarTopic,
};

export function useGrammarLessons(topic?: GrammarTopic) {
  return useQuery<GrammarLessonsListData>({
    queryKey: queryKeys.grammar.lessons(topic),
    queryFn: async () => {
      const search = topic ? `?topic=${encodeURIComponent(topic)}` : "";
      const res = await apiClient<ApiResponse<GrammarLessonsListData>>(
        `/grammar/lessons${search}`
      );
      return res.data;
    },
  });
}

export function useGrammarLessonDetail(chapter: number) {
  return useQuery<GrammarLessonDetailData>({
    queryKey: queryKeys.grammar.detail(chapter),
    queryFn: async () => {
      const res = await apiClient<ApiResponse<GrammarLessonDetailData>>(
        `/grammar/lessons/${chapter}`
      );
      return res.data;
    },
    enabled: Number.isInteger(chapter) && chapter >= 1 && chapter <= 25,
  });
}

export function useToggleGrammarChapter(chapter: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (completed: boolean) => {
      const res = await apiClient<ApiResponse<UpdateProgressData>>(
        "/progress",
        {
          method: "POST",
          body: {
            area: "grammar_chapter",
            refKey: `chapter:${chapter}`,
            completed,
          },
        }
      );
      return res.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.grammar.detail(chapter),
      });
      void queryClient.invalidateQueries({
        queryKey: ["grammar", "lessons"],
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.progress.summary,
      });
    },
  });
}

export function useToggleReadingPreferences() {
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const setSession = useAuthStore((s) => s.setSession);
  const showFurigana = usePreferenceStore((s) => s.showFurigana);
  const showRomaji = usePreferenceStore((s) => s.showRomaji);
  const setShowFurigana = usePreferenceStore((s) => s.setShowFurigana);
  const setShowRomaji = usePreferenceStore((s) => s.setShowRomaji);

  const toggleFurigana = async () => {
    const next = !showFurigana;
    setShowFurigana(next);
    if (user && accessToken) {
      try {
        const res = await apiClient<ApiResponse<UserProfile>>(
          "/users/me/settings",
          {
            method: "PATCH",
            body: { showFurigana: next },
          }
        );
        setSession(accessToken, res.data);
      } catch {
        // Guest or network fallback already saved in Zustand localStorage
      }
    }
  };

  const toggleRomaji = async () => {
    const next = !showRomaji;
    setShowRomaji(next);
    if (user && accessToken) {
      try {
        const res = await apiClient<ApiResponse<UserProfile>>(
          "/users/me/settings",
          {
            method: "PATCH",
            body: { showRomaji: next },
          }
        );
        setSession(accessToken, res.data);
      } catch {
        // Guest or network fallback already saved in Zustand localStorage
      }
    }
  };

  return {
    showFurigana,
    showRomaji,
    toggleFurigana,
    toggleRomaji,
  };
}
