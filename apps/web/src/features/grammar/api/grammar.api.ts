import type {
  GrammarLessonDetailData,
  GrammarLessonSummaryDto,
  GrammarLessonsListData,
  GrammarPointDto,
  GrammarTopic,
  UpdateProgressData,
} from "@samido/shared";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { queryKeys } from "../../../lib/query-keys";
import { loadGrammarLessonsData } from "../../../lib/static-data";
import { usePreferenceStore } from "../../../stores/preference.store";
import { useProgressStore } from "../../../stores/progress.store";

export type {
  GrammarLessonDetailData,
  GrammarLessonSummaryDto,
  GrammarLessonsListData,
  GrammarPointDto,
  GrammarTopic,
};

export function useGrammarLessons(topic?: GrammarTopic) {
  const completedChapters = useProgressStore((s) => s.completedGrammarChapters);

  const query = useQuery({
    queryKey: queryKeys.grammar.all,
    queryFn: loadGrammarLessonsData,
    staleTime: Infinity,
  });

  const data = useMemo<GrammarLessonsListData | undefined>(() => {
    if (!query.data) return undefined;

    const completedSet = new Set(completedChapters);
    const sortedLessons = [...query.data].sort(
      (a, b) => a.sort_order - b.sort_order,
    );

    const lessons: GrammarLessonSummaryDto[] = sortedLessons.map((lesson) => ({
      chapter: lesson.chapter,
      slug: lesson.slug,
      title: lesson.title,
      summary: lesson.summary,
      isCompleted: completedSet.has(lesson.chapter),
    }));

    const points: GrammarPointDto[] = [];
    for (const lesson of sortedLessons) {
      const sortedPoints = [...lesson.points].sort(
        (a, b) => a.sort_order - b.sort_order,
      );
      for (const point of sortedPoints) {
        if (topic && point.topic !== topic) continue;
        points.push({
          id: lesson.chapter * 100 + point.sort_order,
          chapter: lesson.chapter,
          lessonTitle: lesson.title,
          topic: point.topic,
          title: point.title,
          pattern: point.pattern,
          content: point.content,
        });
      }
    }

    return { lessons, points };
  }, [query.data, completedChapters, topic]);

  return {
    ...query,
    data,
  };
}

export function useGrammarLessonDetail(chapter: number) {
  const completedChapters = useProgressStore((s) => s.completedGrammarChapters);
  const isValidChapter =
    Number.isInteger(chapter) && chapter >= 1 && chapter <= 25;

  const query = useQuery({
    queryKey: queryKeys.grammar.all,
    queryFn: loadGrammarLessonsData,
    staleTime: Infinity,
    enabled: isValidChapter,
  });

  const data = useMemo<GrammarLessonDetailData | undefined>(() => {
    if (!query.data || !isValidChapter) return undefined;

    const lesson = query.data.find((item) => item.chapter === chapter);
    if (!lesson) return undefined;

    const sortedPoints = [...lesson.points].sort(
      (a, b) => a.sort_order - b.sort_order,
    );

    return {
      chapter: lesson.chapter,
      slug: lesson.slug,
      title: lesson.title,
      summary: lesson.summary,
      isCompleted: completedChapters.includes(lesson.chapter),
      points: sortedPoints.map((point) => ({
        id: lesson.chapter * 100 + point.sort_order,
        chapter: lesson.chapter,
        lessonTitle: lesson.title,
        topic: point.topic,
        title: point.title,
        pattern: point.pattern,
        content: point.content,
      })),
    };
  }, [query.data, chapter, isValidChapter, completedChapters]);

  const isNotFound =
    !isValidChapter || (!query.isLoading && !query.isError && !data);

  return {
    ...query,
    data,
    isError: query.isError || isNotFound,
  };
}

export function useToggleGrammarChapter(chapter: number) {
  return useMutation({
    mutationFn: async (completed: boolean): Promise<UpdateProgressData> => {
      useProgressStore.getState().toggleGrammarChapter(chapter, completed);
      return {
        area: "grammar_chapter",
        refKey: `chapter:${chapter}`,
        completed,
      };
    },
  });
}

export function useToggleReadingPreferences() {
  const showFurigana = usePreferenceStore((s) => s.showFurigana);
  const showRomaji = usePreferenceStore((s) => s.showRomaji);
  const setShowFurigana = usePreferenceStore((s) => s.setShowFurigana);
  const setShowRomaji = usePreferenceStore((s) => s.setShowRomaji);

  const toggleFurigana = async () => {
    setShowFurigana(!showFurigana);
  };

  const toggleRomaji = async () => {
    setShowRomaji(!showRomaji);
  };

  return {
    showFurigana,
    showRomaji,
    toggleFurigana,
    toggleRomaji,
  };
}
