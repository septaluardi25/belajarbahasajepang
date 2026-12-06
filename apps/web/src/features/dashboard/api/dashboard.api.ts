import type { ProgressSummaryData } from "@samido/shared";
import { useMemo } from "react";

import { computeProgressSummary } from "../../../lib/progress-summary";
import { usePreferenceStore } from "../../../stores/preference.store";
import { useProgressStore } from "../../../stores/progress.store";
import { useQuizHistoryStore } from "../../../stores/quiz-history.store";
import { useSrsStore } from "../../../stores/srs.store";

export type { ProgressSummaryData };

export function useProgressSummary() {
  const completedKanaRows = useProgressStore((s) => s.completedKanaRows);
  const completedGrammarChapters = useProgressStore(
    (s) => s.completedGrammarChapters,
  );
  const srsCardsMap = useSrsStore((s) => s.cards);
  const quizSessions = useQuizHistoryStore((s) => s.sessions);
  const dailyNewCards = usePreferenceStore((s) => s.dailyNewCards);

  const data = useMemo<ProgressSummaryData>(
    () =>
      computeProgressSummary({
        completedKanaRows,
        completedGrammarChapters,
        srsCards: Object.values(srsCardsMap),
        dailyNewCards,
        quizSessions,
      }),
    [
      completedKanaRows,
      completedGrammarChapters,
      srsCardsMap,
      dailyNewCards,
      quizSessions,
    ],
  );

  return {
    data,
    isLoading: false,
    isError: false,
    refetch: async () => ({ data }),
  };
}
