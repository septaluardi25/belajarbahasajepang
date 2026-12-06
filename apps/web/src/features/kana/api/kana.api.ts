import type {
  KanaDetailData,
  KanaExampleDto,
  KanaListData,
  KanaListItem,
  KanaScript,
  UpdateProgressData,
} from "@samido/shared";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { queryKeys } from "../../../lib/query-keys";
import { loadKanaData } from "../../../lib/static-data";
import { useProgressStore } from "../../../stores/progress.store";

export type {
  KanaDetailData,
  KanaExampleDto,
  KanaListData,
  KanaListItem,
  KanaScript,
};

export function useKanaList(script: KanaScript) {
  const completedKanaRows = useProgressStore((s) => s.completedKanaRows);

  const query = useQuery({
    queryKey: queryKeys.kana.all,
    queryFn: loadKanaData,
    staleTime: Infinity,
  });

  const data = useMemo<KanaListData | undefined>(() => {
    if (!query.data) return undefined;

    const items: KanaListItem[] = query.data
      .filter((item) => item.script === script)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((item) => ({
        id: item.id,
        script: item.script,
        char: item.char,
        romaji: item.romaji,
        rowKey: item.row_key,
        colKey: item.col_key,
        category: item.category,
        counterpartChar: item.counterpart_char,
        hasConfusionNote: Boolean(item.confusion_note),
        sortOrder: item.sort_order,
      }));

    const prefix = `${script}:`;
    const completedRows = completedKanaRows
      .filter((ref) => ref.startsWith(prefix))
      .map((ref) => ref.slice(prefix.length));

    return {
      script,
      completedRows,
      items,
    };
  }, [query.data, script, completedKanaRows]);

  return {
    ...query,
    data,
  };
}

export function useKanaDetail(script: KanaScript, char: string | null) {
  const query = useQuery({
    queryKey: queryKeys.kana.all,
    queryFn: loadKanaData,
    staleTime: Infinity,
    enabled: Boolean(char),
  });

  const data = useMemo<KanaDetailData | undefined>(() => {
    if (!query.data || !char) return undefined;
    const match = query.data.find(
      (item) => item.script === script && item.char === char,
    );
    if (!match) return undefined;

    return {
      id: match.id,
      script: match.script,
      char: match.char,
      romaji: match.romaji,
      rowKey: match.row_key,
      colKey: match.col_key,
      category: match.category,
      counterpartChar: match.counterpart_char,
      confusionNote: match.confusion_note,
      examples: match.examples.map((ex) => ({
        word: ex.word,
        romaji: ex.romaji,
        meaningId: ex.meaning_id,
      })),
    };
  }, [query.data, script, char]);

  const isNotFound = Boolean(char) && !query.isLoading && !query.isError && !data;

  return {
    ...query,
    data,
    isError: query.isError || isNotFound,
  };
}

export function useToggleKanaRow(script: KanaScript) {
  return useMutation({
    mutationFn: async ({
      rowKey,
      completed,
    }: {
      rowKey: string;
      completed: boolean;
    }): Promise<UpdateProgressData> => {
      useProgressStore.getState().toggleKanaRow(script, rowKey, completed);
      return {
        area: "kana_row",
        refKey: `${script}:${rowKey}`,
        completed,
      };
    },
  });
}
