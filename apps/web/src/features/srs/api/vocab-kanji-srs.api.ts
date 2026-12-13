import type {
  AddSrsDeckInput,
  AddSrsDeckResponseData,
  KanjiDetailData,
  KanjiGroup,
  KanjiListData,
  SrsDueCardDto,
  SrsDueResponseData,
  SubmitSrsReviewInput,
  SubmitSrsReviewResponseData,
  ThematicGroup,
  ThematicLessonDetailData,
  ThematicLessonSummaryDto,
  VocabularyItemDto,
  VocabularyLessonData,
} from "@samido/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";

import { queryKeys } from "../../../lib/query-keys";
import {
  loadKanjiData,
  loadThematicLessonsData,
  loadVocabularyData,
} from "../../../lib/static-data";
import { usePreferenceStore } from "../../../stores/preference.store";
import { useProgressStore } from "../../../stores/progress.store";
import { type AddSrsCardEntry, useSrsStore } from "../../../stores/srs.store";

export type {
  AddSrsDeckInput,
  AddSrsDeckResponseData,
  KanjiDetailData,
  KanjiGroup,
  KanjiListData,
  SrsDueResponseData,
  SubmitSrsReviewInput,
  SubmitSrsReviewResponseData,
  ThematicGroup,
  ThematicLessonDetailData,
  ThematicLessonSummaryDto,
  VocabularyLessonData,
};

export function useVocabularyChapter(lesson: number) {
  const srsCards = useSrsStore((s) => s.cards);
  const isValidLesson = Number.isInteger(lesson) && lesson >= 1 && lesson <= 25;

  const query = useQuery({
    queryKey: queryKeys.vocabulary.all,
    queryFn: loadVocabularyData,
    staleTime: Infinity,
    enabled: isValidLesson,
  });

  const data = useMemo<VocabularyLessonData | undefined>(() => {
    if (!query.data || !isValidLesson) return undefined;

    const chapterItems: VocabularyItemDto[] = query.data
      .filter((item) => item.chapter === lesson)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((item) => ({
        id: item.id,
        lessonId: item.chapter,
        kana: item.kana,
        kanji: item.kanji,
        romaji: item.romaji,
        meaningId: item.meaning_id,
        partOfSpeech: item.part_of_speech,
      }));

    const inSrsDeck =
      chapterItems.length > 0 &&
      chapterItems.every((item) => Boolean(srsCards[`vocab:${item.id}`]));

    return {
      lesson,
      inSrsDeck,
      items: chapterItems,
    };
  }, [query.data, lesson, isValidLesson, srsCards]);

  const isNotFound =
    !isValidLesson || (!query.isLoading && !query.isError && !data);

  return {
    ...query,
    data,
    isError: query.isError || isNotFound,
  };
}

export function useKanjiList(group?: KanjiGroup) {
  const query = useQuery({
    queryKey: queryKeys.kanji.all,
    queryFn: loadKanjiData,
    staleTime: Infinity,
  });

  const data = useMemo<KanjiListData | undefined>(() => {
    if (!query.data) return undefined;

    const items = query.data
      .filter((item) => (!group ? true : item.group_key === group))
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((item) => ({
        id: item.id,
        character: item.character,
        meaningId: item.meaning_id,
        onyomi: item.onyomi,
        kunyomi: item.kunyomi,
        strokeCount: item.stroke_count,
        groupKey: item.group_key,
        kanjivgFile: item.kanjivg_file,
      }));

    return { items };
  }, [query.data, group]);

  return {
    ...query,
    data,
  };
}

export function useKanjiDetail(char: string | null) {
  const query = useQuery({
    queryKey: queryKeys.kanji.all,
    queryFn: loadKanjiData,
    staleTime: Infinity,
    enabled: Boolean(char),
  });

  const data = useMemo<KanjiDetailData | undefined>(() => {
    if (!query.data || !char) return undefined;
    const item = query.data.find((k) => k.character === char);
    if (!item) return undefined;

    return {
      id: item.id,
      character: item.character,
      meaningId: item.meaning_id,
      mnemonicId: item.mnemonic_id,
      onyomi: item.onyomi,
      kunyomi: item.kunyomi,
      strokeCount: item.stroke_count,
      groupKey: item.group_key,
      kanjivgFile: item.kanjivg_file,
      examples: item.examples.map((ex) => ({
        word: ex.word,
        reading: ex.reading,
        romaji: ex.romaji,
        meaningId: ex.meaning_id,
        readingType: ex.reading_type,
      })),
    };
  }, [query.data, char]);

  const isNotFound =
    Boolean(char) && !query.isLoading && !query.isError && !data;

  return {
    ...query,
    data,
    isError: query.isError || isNotFound,
  };
}

export function useThematicLessons(group?: ThematicGroup) {
  const completedSlugs = useProgressStore((s) => s.completedThematicSlugs);
  const srsCards = useSrsStore((s) => s.cards);

  const query = useQuery({
    queryKey: queryKeys.thematic.all,
    queryFn: loadThematicLessonsData,
    staleTime: Infinity,
  });

  const data = useMemo<
    | {
        items: ThematicLessonSummaryDto[];
        totalCount: number;
        completedCount: number;
      }
    | undefined
  >(() => {
    if (!query.data) return undefined;

    const completedSet = new Set(completedSlugs ?? []);
    const allSorted = [...query.data].sort((a, b) => a.sort_order - b.sort_order);

    const mappedAll: ThematicLessonSummaryDto[] = allSorted.map((lesson) => ({
      slug: lesson.slug,
      groupKey: lesson.group_key,
      title: lesson.title,
      jpTitle: lesson.jp_title,
      summary: lesson.summary,
      layout: lesson.layout,
      grammarRefChapter: lesson.grammar_ref_chapter,
      sortOrder: lesson.sort_order,
      itemCount: lesson.items.length,
      isCompleted: completedSet.has(lesson.slug),
      inSrsDeck:
        lesson.items.length > 0 &&
        lesson.items.every((it) =>
          Boolean(srsCards[`thematic:${lesson.slug}:${it.id}`]),
        ),
    }));

    const items = group
      ? mappedAll.filter((item) => item.groupKey === group)
      : mappedAll;

    return {
      items,
      totalCount: mappedAll.length,
      completedCount: mappedAll.filter((m) => m.isCompleted).length,
    };
  }, [query.data, group, completedSlugs, srsCards]);

  return {
    ...query,
    data,
  };
}

export function useThematicLessonDetail(slug: string | null) {
  const completedSlugs = useProgressStore((s) => s.completedThematicSlugs);
  const srsCards = useSrsStore((s) => s.cards);

  const query = useQuery({
    queryKey: queryKeys.thematic.all,
    queryFn: loadThematicLessonsData,
    staleTime: Infinity,
    enabled: Boolean(slug),
  });

  const data = useMemo<
    | {
        lesson: ThematicLessonDetailData;
        prevLesson: { slug: string; title: string } | null;
        nextLesson: { slug: string; title: string } | null;
      }
    | undefined
  >(() => {
    if (!query.data || !slug) return undefined;

    const sorted = [...query.data].sort((a, b) => a.sort_order - b.sort_order);
    const idx = sorted.findIndex((l) => l.slug === slug);
    if (idx === -1) return undefined;

    const lesson = sorted[idx];
    if (!lesson) return undefined;
    const prev = idx > 0 ? sorted[idx - 1] ?? null : null;
    const next = idx < sorted.length - 1 ? sorted[idx + 1] ?? null : null;
    const completedSet = new Set(completedSlugs ?? []);

    return {
      lesson: {
        slug: lesson.slug,
        groupKey: lesson.group_key,
        title: lesson.title,
        jpTitle: lesson.jp_title,
        summary: lesson.summary,
        layout: lesson.layout,
        tipMd: lesson.tip_md,
        grammarRefChapter: lesson.grammar_ref_chapter,
        sortOrder: lesson.sort_order,
        itemCount: lesson.items.length,
        isCompleted: completedSet.has(lesson.slug),
        inSrsDeck:
          lesson.items.length > 0 &&
          lesson.items.every((it) =>
            Boolean(srsCards[`thematic:${lesson.slug}:${it.id}`]),
          ),
        items: lesson.items.map((it) => ({
          id: it.id,
          kana: it.kana,
          kanji: it.kanji,
          romaji: it.romaji,
          meaningId: it.meaning_id,
          subGroup: it.sub_group ?? null,
          pairPolite: it.pair_polite ?? null,
          noteId: it.note_id ?? null,
          isException: Boolean(it.is_exception),
        })),
      },
      prevLesson: prev ? { slug: prev.slug, title: prev.title } : null,
      nextLesson: next ? { slug: next.slug, title: next.title } : null,
    };
  }, [query.data, slug, completedSlugs, srsCards]);

  const isNotFound =
    Boolean(slug) && !query.isLoading && !query.isError && !data;

  return {
    ...query,
    data,
    isError: query.isError || isNotFound,
  };
}

export function useToggleThematicLesson(slug: string) {
  return useMutation({
    mutationFn: async (completed: boolean): Promise<boolean> => {
      useProgressStore.getState().toggleThematicLesson(slug, completed);
      return completed;
    },
  });
}

export function useAddSrsDeck() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (
      input: AddSrsDeckInput,
    ): Promise<AddSrsDeckResponseData> => {
      const entries: AddSrsCardEntry[] = [];

      if (input.source === "lesson") {
        const chapter = Number(input.ref);
        const vocab = await loadVocabularyData();
        const items = vocab
          .filter((v) => v.chapter === chapter)
          .sort((a, b) => a.sort_order - b.sort_order);

        for (const item of items) {
          entries.push({
            cardKey: `vocab:${item.id}`,
            itemType: "vocab",
            itemRef: String(item.id),
          });
        }
      } else if (input.source === "kanji_group") {
        const kanjiList = await loadKanjiData();
        const items = kanjiList
          .filter((k) => k.group_key === input.ref)
          .sort((a, b) => a.sort_order - b.sort_order);

        for (const item of items) {
          entries.push({
            cardKey: `kanji:${item.character}`,
            itemType: "kanji",
            itemRef: item.character,
          });
        }
      } else {
        const thematicList = await loadThematicLessonsData();
        const lesson = thematicList.find((l) => l.slug === input.ref);
        if (lesson) {
          for (const item of lesson.items) {
            entries.push({
              cardKey: `thematic:${lesson.slug}:${item.id}`,
              itemType: "thematic",
              itemRef: `${lesson.slug}:${item.id}`,
            });
          }
        }
      }

      const { addedCount } = useSrsStore.getState().addDeckCards(entries);
      return { addedCount };
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.srs.due });
    },
  });
}

export function useSrsDue() {
  return useQuery<SrsDueResponseData>({
    queryKey: queryKeys.srs.due,
    queryFn: async () => {
      const [vocabList, kanjiList, thematicList] = await Promise.all([
        loadVocabularyData(),
        loadKanjiData(),
        loadThematicLessonsData(),
      ]);

      const vocabById = new Map(vocabList.map((v) => [String(v.id), v]));
      const kanjiByChar = new Map(kanjiList.map((k) => [k.character, k]));
      const thematicItemByRef = new Map<
        string,
        {
          lessonTitle: string;
          item: (typeof thematicList)[number]["items"][number];
        }
      >();
      for (const lesson of thematicList) {
        for (const item of lesson.items) {
          thematicItemByRef.set(`${lesson.slug}:${item.id}`, {
            lessonTitle: lesson.title,
            item,
          });
        }
      }

      const dailyLimit = usePreferenceStore.getState().dailyNewCards;
      const dueQueue = useSrsStore.getState().getDueQueue(dailyLimit);

      const cards: SrsDueCardDto[] = [];

      for (const card of dueQueue.queue) {
        if (card.itemType === "vocab") {
          const item = vocabById.get(card.itemRef);
          if (!item) continue;
          cards.push({
            cardId: card.cardId,
            itemType: "vocab",
            isNew: card.firstReviewedAt === null,
            front: {
              primary: item.kanji ?? item.kana,
              secondary: item.kanji ? item.kana : `Bab ${item.chapter}`,
            },
            back: {
              meaningId: item.meaning_id,
              romaji: item.romaji,
              detail: `Bab ${item.chapter} • ${item.part_of_speech}`,
            },
          });
        } else if (card.itemType === "kanji") {
          const item = kanjiByChar.get(card.itemRef);
          if (!item) continue;
          const onText = item.onyomi.length > 0 ? item.onyomi.join("・") : "—";
          const kunText =
            item.kunyomi.length > 0 ? item.kunyomi.join("・") : "—";
          const exSummary = item.examples
            .slice(0, 2)
            .map((e) => `${e.word} (${e.reading}: ${e.meaning_id})`)
            .join(" • ");

          cards.push({
            cardId: card.cardId,
            itemType: "kanji",
            isNew: card.firstReviewedAt === null,
            front: {
              primary: item.character,
              secondary: `${item.stroke_count} goresan`,
            },
            back: {
              meaningId: item.meaning_id,
              romaji: `On: ${onText} | Kun: ${kunText}`,
              detail: exSummary,
            },
          });
        } else {
          const found = thematicItemByRef.get(card.itemRef);
          if (!found) continue;
          const { lessonTitle, item } = found;
          const detailParts = [lessonTitle];
          if (item.pair_polite) detailParts.push(item.pair_polite);
          if (item.note_id) detailParts.push(item.note_id);

          cards.push({
            cardId: card.cardId,
            itemType: "thematic",
            isNew: card.firstReviewedAt === null,
            front: {
              primary: item.kanji ?? item.kana,
              secondary: item.kanji ? item.kana : lessonTitle,
            },
            back: {
              meaningId: item.meaning_id,
              romaji: item.romaji,
              detail: detailParts.join(" • "),
            },
          });
        }
      }

      return {
        dueReviewCount: dueQueue.dueReviewCount,
        newAvailableToday: dueQueue.newAvailableToday,
        cards,
      };
    },
  });
}

export function useSubmitSrsReview() {
  return useMutation({
    mutationFn: async (
      input: SubmitSrsReviewInput,
    ): Promise<SubmitSrsReviewResponseData> => {
      const updated = useSrsStore
        .getState()
        .reviewCard(input.cardId, input.grade);

      if (!updated) {
        throw new Error("Kartu SRS tidak ditemukan.");
      }

      return {
        cardId: updated.cardId,
        intervalDays: updated.intervalDays,
        easeFactor: updated.easeFactor,
        repetitions: updated.repetitions,
        dueAt: updated.dueAt,
      };
    },
  });
}

export function useUpdateDailyNewCards() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (dailyNewCards: number): Promise<number> => {
      usePreferenceStore.getState().setDailyNewCards(dailyNewCards);
      return usePreferenceStore.getState().dailyNewCards;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.srs.due });
    },
  });
}
