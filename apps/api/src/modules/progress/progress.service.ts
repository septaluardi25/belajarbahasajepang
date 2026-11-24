import type {
  ProgressSummaryData,
  UpdateProgressData,
  UpdateProgressInput,
} from "@samido/shared";
import { computeNextAction } from "./progress.next-action";
import { fetchRawProgressSummary, setLessonProgress } from "./progress.repo";

export async function updateUserProgress(
  userId: number,
  input: UpdateProgressInput,
): Promise<UpdateProgressData> {
  await setLessonProgress({
    userId,
    area: input.area,
    refKey: input.refKey,
    completed: input.completed,
  });

  return {
    area: input.area,
    refKey: input.refKey,
    completed: input.completed,
  };
}

export async function getUserProgressSummary(
  userId: number,
): Promise<ProgressSummaryData> {
  const raw = await fetchRawProgressSummary(userId);
  const nextAction = computeNextAction({
    hiraganaRowsCompleted: raw.hiraganaRowsCompleted,
    hiraganaRowsTotal: raw.hiraganaRowsTotal,
    katakanaRowsCompleted: raw.katakanaRowsCompleted,
    katakanaRowsTotal: raw.katakanaRowsTotal,
    srsDueCount: raw.srsDueCount,
    grammarChaptersCompleted: raw.grammarChaptersCompleted,
    grammarChaptersTotal: raw.grammarChaptersTotal,
    nextGrammarChapter: raw.nextGrammarChapter,
  });

  return {
    hiraganaRowsCompleted: raw.hiraganaRowsCompleted,
    hiraganaRowsTotal: raw.hiraganaRowsTotal,
    katakanaRowsCompleted: raw.katakanaRowsCompleted,
    katakanaRowsTotal: raw.katakanaRowsTotal,
    grammarChaptersCompleted: raw.grammarChaptersCompleted,
    grammarChaptersTotal: raw.grammarChaptersTotal,
    srsDueCount: raw.srsDueCount,
    srsTotalCards: raw.srsTotalCards,
    recentQuizzes: raw.recentQuizzes,
    nextAction,
  };
}
