import { z } from "zod";
import { GRAMMAR_TOPICS } from "../constants/index";

export const SENTENCE_TOKEN_ROLES = [
  "S",
  "O",
  "P",
  "particle",
  "other",
] as const;

export type SentenceTokenRole = (typeof SENTENCE_TOKEN_ROLES)[number];

export const sentenceTokenSchema = z.object({
  t: z.string().min(1),
  role: z.enum(SENTENCE_TOKEN_ROLES),
});

export type SentenceToken = z.infer<typeof sentenceTokenSchema>;

export const grammarTextBlockSchema = z.object({
  type: z.literal("text"),
  md: z.string().min(1),
});

export const grammarPatternBlockSchema = z.object({
  type: z.literal("pattern"),
  value: z.string().min(1),
});

export const grammarExampleBlockSchema = z.object({
  type: z.literal("example"),
  jp: z.array(sentenceTokenSchema).min(1),
  romaji: z.string().min(1),
  id: z.array(sentenceTokenSchema).min(1),
});

export const grammarComparisonRowSchema = z.object({
  left: z.string().min(1),
  right: z.string().min(1),
});

export const grammarComparisonBlockSchema = z.object({
  type: z.literal("comparison"),
  title: z.string().min(1),
  leftLabel: z.string().min(1),
  rightLabel: z.string().min(1),
  rows: z.array(grammarComparisonRowSchema).min(1),
});

export const grammarConjugationFormsSchema = z.object({
  dictionary: z.string().min(1),
  masu: z.string().min(1),
  masen: z.string().min(1),
  mashita: z.string().min(1),
  masendeshita: z.string().min(1),
  te: z.string().min(1).optional(),
  ta: z.string().min(1).optional(),
});

export const grammarConjugationTableBlockSchema = z.object({
  type: z.literal("conjugation-table"),
  word: z.string().min(1),
  group: z.string().min(1),
  meaning_id: z.string().min(1),
  forms: grammarConjugationFormsSchema,
});

export const grammarContentBlockSchema = z.discriminatedUnion("type", [
  grammarTextBlockSchema,
  grammarPatternBlockSchema,
  grammarExampleBlockSchema,
  grammarComparisonBlockSchema,
  grammarConjugationTableBlockSchema,
]);

export type GrammarContentBlock = z.infer<typeof grammarContentBlockSchema>;

export const grammarPointSeedItemSchema = z.object({
  topic: z.enum(GRAMMAR_TOPICS),
  title: z.string().min(1).max(150),
  pattern: z.string().min(1).max(150),
  sort_order: z.number().int().positive(),
  content: z
    .array(grammarContentBlockSchema)
    .min(2)
    .refine(
      (blocks) =>
        blocks.filter((b) => b.type === "example").length >= 3,
      {
        message:
          "Setiap poin tata bahasa wajib memiliki minimal 3 contoh kalimat berdiagram S-O-P (type: 'example')",
      }
    ),
});

export type GrammarPointSeedItem = z.infer<typeof grammarPointSeedItemSchema>;

export const grammarLessonSeedItemSchema = z.object({
  chapter: z.number().int().min(1).max(25),
  slug: z
    .string()
    .min(3)
    .max(64)
    .regex(/^[a-z0-9-]+$/),
  title: z.string().min(3).max(150),
  summary: z.string().min(10).max(500),
  sort_order: z.number().int().min(1).max(25),
  points: z.array(grammarPointSeedItemSchema).min(2),
});

export type GrammarLessonSeedItem = z.infer<typeof grammarLessonSeedItemSchema>;

export const grammarLessonSeedListSchema = z
  .array(grammarLessonSeedItemSchema)
  .min(5);

export const grammarLessonsQuerySchema = z.object({
  topic: z.enum(GRAMMAR_TOPICS).optional(),
});

export type GrammarLessonsQueryInput = z.infer<
  typeof grammarLessonsQuerySchema
>;

export const grammarChapterParamsSchema = z.object({
  chapter: z.coerce.number().int(),
});

export type GrammarChapterParams = z.infer<typeof grammarChapterParamsSchema>;

export interface GrammarLessonSummaryDto {
  chapter: number;
  slug: string;
  title: string;
  summary: string;
  isCompleted: boolean;
}

export interface GrammarPointDto {
  id: number;
  chapter?: number;
  lessonTitle?: string;
  topic: (typeof GRAMMAR_TOPICS)[number];
  title: string;
  pattern: string;
  content: GrammarContentBlock[];
}

export interface GrammarLessonsListData {
  lessons: GrammarLessonSummaryDto[];
  points: GrammarPointDto[];
}

export interface GrammarLessonDetailData {
  chapter: number;
  slug: string;
  title: string;
  summary: string;
  isCompleted: boolean;
  points: GrammarPointDto[];
}
