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
  VocabularyItemDto,
  VocabularyLessonData,
} from "@samido/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";

import { queryKeys } from "../../../lib/query-keys";
import { loadKanjiData, loadVocabularyData } from "../../../lib/static-data";
import { usePreferenceStore } from "../../../stores/preference.store";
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
      } else {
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
      const [vocabList, kanjiList] = await Promise.all([
        loadVocabularyData(),
        loadKanjiData(),
      ]);

      const vocabById = new Map(vocabList.map((v) => [String(v.id), v]));
      const kanjiByChar = new Map(kanjiList.map((k) => [k.character, k]));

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
        } else {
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
