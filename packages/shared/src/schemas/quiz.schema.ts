import { z } from "zod";
import {
  GRAMMAR_TOPICS,
  KANA_SCRIPTS,
  QUIZ_ANSWER_TYPES,
  QUIZ_HISTORY_SORTS,
  QUIZ_KANA_COUNTS,
  QUIZ_KANA_LEVELS,
  QUIZ_KANA_MODES,
  QUIZ_KINDS,
} from "../constants/index";

export const kanaWordSeedItemSchema = z.object({
  script: z.enum(KANA_SCRIPTS),
  word: z.string().min(1).max(32),
  romaji: z.string().min(1).max(64),
  meaning_id: z.string().min(1).max(255),
  level: z.number().int().min(1).max(4),
});

export const kanaWordSeedListSchema = z.array(kanaWordSeedItemSchema).min(480);

export type KanaWordSeedItem = z.infer<typeof kanaWordSeedItemSchema>;

// --- F8.1: Skema 4 Tipe Soal Tata Bahasa (DATABASE_DESIGN.md §4.6) ---

export const grammarParticlePromptSchema = z.object({
  sentence: z.string().min(1),
  translation_id: z.string().min(1),
});

export const grammarConjugationPromptSchema = z.object({
  baseWord: z.string().min(1),
  wordGroup: z.string().min(1),
  targetForm: z.string().min(1),
  hint_id: z.string().min(1),
});

export const grammarReorderPromptSchema = z.object({
  instruction_id: z.string().min(1),
  translation_id: z.string().min(1),
});

export const grammarMcqPromptSchema = z.object({
  question: z.string().min(1),
});

export type GrammarParticlePrompt = z.infer<typeof grammarParticlePromptSchema>;
export type GrammarConjugationPrompt = z.infer<
  typeof grammarConjugationPromptSchema
>;
export type GrammarReorderPrompt = z.infer<typeof grammarReorderPromptSchema>;
export type GrammarMcqPrompt = z.infer<typeof grammarMcqPromptSchema>;

export type GrammarQuestionPromptData =
  | GrammarParticlePrompt
  | GrammarConjugationPrompt
  | GrammarReorderPrompt
  | GrammarMcqPrompt;

const grammarQuestionBaseSchema = z.object({
  chapter: z.number().int().min(1).max(25),
  topic: z.enum(GRAMMAR_TOPICS),
  explanation: z.string().min(5).max(1000),
});

export const grammarParticleQuestionSeedSchema =
  grammarQuestionBaseSchema.extend({
    type: z.literal("particle"),
    prompt_json: grammarParticlePromptSchema,
    options_json: z.array(z.string().min(1)).length(4),
    answer_json: z.array(z.string().min(1)).min(1),
  });

export const grammarConjugationQuestionSeedSchema =
  grammarQuestionBaseSchema.extend({
    type: z.literal("conjugation"),
    prompt_json: grammarConjugationPromptSchema,
    options_json: z.null(),
    answer_json: z.array(z.string().min(1)).min(1),
  });

export const grammarReorderQuestionSeedSchema =
  grammarQuestionBaseSchema.extend({
    type: z.literal("reorder"),
    prompt_json: grammarReorderPromptSchema,
    options_json: z.array(z.string().min(1)).min(3).max(8),
    answer_json: z.array(z.string().min(1)).min(1),
  });

export const grammarMcqQuestionSeedSchema = grammarQuestionBaseSchema.extend({
  type: z.literal("mcq"),
  prompt_json: grammarMcqPromptSchema,
  options_json: z.array(z.string().min(1)).length(4),
  answer_json: z.array(z.string().min(1)).min(1),
});

export const grammarQuestionSeedItemSchema = z.discriminatedUnion("type", [
  grammarParticleQuestionSeedSchema,
  grammarConjugationQuestionSeedSchema,
  grammarReorderQuestionSeedSchema,
  grammarMcqQuestionSeedSchema,
]);

export type GrammarQuestionSeedItem = z.infer<
  typeof grammarQuestionSeedItemSchema
>;

export const grammarQuestionSeedListSchema = z
  .array(grammarQuestionSeedItemSchema)
  .min(75);

// --- Pengaturan Sesi Kuis ---

export const kanaQuizConfigSchema = z.object({
  mode: z.enum(QUIZ_KANA_MODES),
  level: z.union([
    z.literal(QUIZ_KANA_LEVELS[0]),
    z.literal(QUIZ_KANA_LEVELS[1]),
    z.literal(QUIZ_KANA_LEVELS[2]),
    z.literal(QUIZ_KANA_LEVELS[3]),
  ]),
  count: z.union([
    z.literal(QUIZ_KANA_COUNTS[0]),
    z.literal(QUIZ_KANA_COUNTS[1]),
    z.literal(QUIZ_KANA_COUNTS[2]),
  ]),
  answerType: z.enum(QUIZ_ANSWER_TYPES),
});

export type KanaQuizConfigInput = z.infer<typeof kanaQuizConfigSchema>;

export const grammarQuizConfigSchema = z
  .object({
    scope: z.enum(["chapters", "topic"]),
    chapters: z.array(z.number().int().min(1).max(25)).optional(),
    topic: z.enum(GRAMMAR_TOPICS).nullable().optional(),
    count: z.union([z.literal(10), z.literal(15), z.literal(20)]),
  })
  .superRefine((val, ctx) => {
    if (val.scope === "chapters") {
      if (!Array.isArray(val.chapters) || val.chapters.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["chapters"],
          message: "Pilih minimal 1 bab untuk cakupan bab",
        });
      }
    } else if (!val.topic) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["topic"],
        message: "Pilih 1 topik untuk cakupan topik",
      });
    }
  });

export type GrammarQuizConfigInput = z.infer<typeof grammarQuizConfigSchema>;

export const vocabQuizConfigSchema = z
  .object({
    scope: z.enum(["chapters", "thematic"]),
    chapters: z.array(z.number().int().min(1).max(25)).optional(),
    thematicSlugs: z.array(z.string().regex(/^[a-z0-9-]+$/)).optional(),
    direction: z.enum(["jp_to_id", "id_to_jp"]),
    count: z.union([z.literal(10), z.literal(15), z.literal(20)]),
  })
  .superRefine((val, ctx) => {
    if (val.scope === "chapters") {
      if (!Array.isArray(val.chapters) || val.chapters.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["chapters"],
          message: "Pilih minimal 1 bab kosakata",
        });
      }
    } else if (
      !Array.isArray(val.thematicSlugs) ||
      val.thematicSlugs.length === 0
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["thematicSlugs"],
        message: "Pilih minimal 1 modul pelajaran tematik",
      });
    }
  });

export type VocabQuizConfigInput = z.infer<typeof vocabQuizConfigSchema>;

export const retryQuizConfigSchema = z.object({
  retryFromSessionId: z.number().int().positive(),
});

export type RetryQuizConfigInput = z.infer<typeof retryQuizConfigSchema>;

export const createQuizSchema = z.union([
  z.object({
    kind: z.literal("kana"),
    config: z.union([kanaQuizConfigSchema, retryQuizConfigSchema]),
  }),
  z.object({
    kind: z.literal("grammar"),
    config: z.union([grammarQuizConfigSchema, retryQuizConfigSchema]),
  }),
  z.object({
    kind: z.literal("vocabulary"),
    config: z.union([vocabQuizConfigSchema, retryQuizConfigSchema]),
  }),
]);

export type CreateQuizInput = z.infer<typeof createQuizSchema>;

export const quizSessionIdParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type QuizSessionIdParams = z.infer<typeof quizSessionIdParamsSchema>;

export const submitQuizAnswerSchema = z.object({
  index: z.number().int().min(0),
  answer: z.string().trim().min(1, "Jawaban tidak boleh kosong").max(255),
});

export type SubmitQuizAnswerInput = z.infer<typeof submitQuizAnswerSchema>;

export const quizHistoryQuerySchema = z.object({
  kind: z.enum(QUIZ_KINDS).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce
    .number()
    .int()
    .refine((v) => v === 10 || v === 20 || v === 50, {
      message: "pageSize harus bernilai 10, 20, atau 50",
    })
    .default(10),
  sort: z.enum(QUIZ_HISTORY_SORTS).default("date_desc"),
});

export type QuizHistoryQueryInput = z.infer<typeof quizHistoryQuerySchema>;

export type QuizQuestionType =
  | "mcq"
  | "typing"
  | "particle"
  | "conjugation"
  | "reorder";

export interface StoredQuizQuestion {
  index: number;
  sourceId: number;
  questionType: QuizQuestionType;
  topic: string;
  prompt: string;
  promptData?: GrammarQuestionPromptData;
  options: string[] | null;
  correctAnswer: string;
  acceptedAnswers?: string[];
  explanation: string;
  lessonChapter: number | null;
}

export interface QuizQuestionClientDto {
  index: number;
  questionType: QuizQuestionType;
  topic: string;
  prompt: string;
  promptData?: GrammarQuestionPromptData;
  options: string[] | null;
  lessonChapter?: number | null;
}

export interface CreateQuizResponseData {
  sessionId: number;
  kind: (typeof QUIZ_KINDS)[number];
  total: number;
  questions: QuizQuestionClientDto[];
}

export interface SubmitQuizAnswerResponseData {
  index: number;
  isCorrect: boolean;
  correctAnswer: string;
  explanation: string;
  lessonChapter: number | null;
}

export interface QuizTopicBreakdownDto {
  topic: string;
  total: number;
  correct: number;
  accuracyPercent: number;
}

export interface QuizWrongItemDto {
  index: number;
  prompt: string;
  userAnswer: string;
  correctAnswer: string;
  explanation: string;
  lessonChapter: number | null;
}

export interface QuizSessionResultData {
  sessionId: number;
  kind: (typeof QUIZ_KINDS)[number];
  config: Record<string, unknown>;
  total: number;
  correct: number;
  scorePercent: number;
  durationSeconds: number | null;
  startedAt: string;
  finishedAt: string | null;
  topicBreakdown: QuizTopicBreakdownDto[];
  recommendedChapters: number[];
  wrongItems: QuizWrongItemDto[];
  questions?: QuizQuestionClientDto[];
  answeredIndexes?: number[];
}

export interface QuizHistoryItemDto {
  sessionId: number;
  kind: (typeof QUIZ_KINDS)[number];
  config: Record<string, unknown>;
  total: number;
  correct: number;
  scorePercent: number;
  durationSeconds: number | null;
  finishedAt: string;
}

export interface QuizHistoryResponseData {
  items: QuizHistoryItemDto[];
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
}
