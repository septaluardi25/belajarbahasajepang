import { z } from "zod";
import type { QuizKind } from "../constants/index";

export const PROGRESS_AREAS = ["kana_row", "grammar_chapter"] as const;
export type ProgressArea = (typeof PROGRESS_AREAS)[number];

export const GOJUON_ROW_KEYS = [
  "a",
  "ka",
  "sa",
  "ta",
  "na",
  "ha",
  "ma",
  "ya",
  "ra",
  "wa",
  "n",
] as const;

export const updateProgressSchema = z.object({
  area: z.enum(PROGRESS_AREAS),
  refKey: z
    .string()
    .trim()
    .min(2)
    .max(32)
    .regex(
      /^(hiragana:[a-z0-9_]+|katakana:[a-z0-9_]+|chapter:\d{1,2})$/,
      "Format refKey tidak valid (gunakan hiragana:<baris>, katakana:<baris>, atau chapter:<1..25>)",
    ),
  completed: z.boolean().default(true),
});

export type UpdateProgressInput = z.infer<typeof updateProgressSchema>;

export interface UpdateProgressData {
  area: ProgressArea;
  refKey: string;
  completed: boolean;
}

export interface RecentQuizSummaryDto {
  sessionId: number;
  kind: QuizKind;
  scorePercent: number;
  finishedAt: string;
}

export interface NextActionDto {
  title: string;
  description: string;
  href: string;
}

export interface ProgressSummaryData {
  hiraganaRowsCompleted: number;
  hiraganaRowsTotal: number;
  katakanaRowsCompleted: number;
  katakanaRowsTotal: number;
  grammarChaptersCompleted: number;
  grammarChaptersTotal: number;
  srsDueCount: number;
  srsTotalCards: number;
  recentQuizzes: RecentQuizSummaryDto[];
  nextAction: NextActionDto;
}
