import { z } from "zod";
import { KANJI_GROUPS } from "../constants/index";

// --- Vocabulary ---

export const VOCAB_PARTS_OF_SPEECH = [
  "noun",
  "verb_1",
  "verb_2",
  "verb_3",
  "i_adj",
  "na_adj",
  "adverb",
  "expression",
  "particle",
] as const;

export type VocabPartOfSpeech = (typeof VOCAB_PARTS_OF_SPEECH)[number];

export const vocabularySeedItemSchema = z.object({
  id: z.number().int().positive().optional(),
  chapter: z.number().int().min(1).max(25),
  kana: z.string().min(1).max(64),
  kanji: z.string().min(1).max(64).nullable(),
  romaji: z.string().min(1).max(100),
  meaning_id: z.string().min(1).max(255),
  part_of_speech: z.enum(VOCAB_PARTS_OF_SPEECH),
  sort_order: z.number().int().nonnegative(),
});

export type VocabularySeedItem = z.infer<typeof vocabularySeedItemSchema>;

export const vocabularySeedListSchema = z
  .array(vocabularySeedItemSchema)
  .min(625);

export const vocabularyQuerySchema = z.object({
  lesson: z.coerce.number().int().min(1).max(25),
});

export type VocabularyQueryInput = z.infer<typeof vocabularyQuerySchema>;

export interface VocabularyItemDto {
  id: number;
  lessonId: number;
  kana: string;
  kanji: string | null;
  romaji: string;
  meaningId: string;
  partOfSpeech: VocabPartOfSpeech;
}

export interface VocabularyLessonData {
  lesson: number;
  inSrsDeck: boolean;
  items: VocabularyItemDto[];
}

// --- Kanji ---

export const KANJI_EXAMPLE_READING_TYPES = ["on", "kun", "special"] as const;
export type KanjiExampleReadingType =
  (typeof KANJI_EXAMPLE_READING_TYPES)[number];

export const kanjiExampleSeedSchema = z.object({
  word: z.string().min(1).max(64),
  reading: z.string().min(1).max(64),
  romaji: z.string().min(1).max(100),
  meaning_id: z.string().min(1).max(255),
  reading_type: z.enum(KANJI_EXAMPLE_READING_TYPES),
});

export const kanjiSeedItemSchema = z.object({
  character: z.string().length(1),
  meaning_id: z.string().min(1).max(255),
  mnemonic_id: z.string().min(10).max(300).optional(),
  onyomi: z.array(z.string().min(1)),
  kunyomi: z.array(z.string().min(1)),
  stroke_count: z.number().int().min(1).max(30),
  jlpt: z.number().int().min(1).max(5).default(5),
  group_key: z.enum(KANJI_GROUPS),
  kanjivg_file: z
    .string()
    .regex(/^[0-9a-f]{5}\.svg$/, "Nama file KanjiVG harus format 5-hex.svg"),
  sort_order: z.number().int().positive(),
  examples: z.array(kanjiExampleSeedSchema).min(3),
});

export type KanjiSeedItem = z.infer<typeof kanjiSeedItemSchema>;

export const kanjiSeedListSchema = z.array(kanjiSeedItemSchema).min(95);

export const kanjiListQuerySchema = z.object({
  group: z.enum(KANJI_GROUPS).optional(),
});

export type KanjiListQueryInput = z.infer<typeof kanjiListQuerySchema>;

export const kanjiCharParamsSchema = z.object({
  char: z.string().trim().min(1).max(4),
});

export type KanjiCharParams = z.infer<typeof kanjiCharParamsSchema>;

export interface KanjiSummaryDto {
  id: number;
  character: string;
  meaningId: string;
  onyomi: string[];
  kunyomi: string[];
  strokeCount: number;
  groupKey: (typeof KANJI_GROUPS)[number];
  kanjivgFile: string;
}

export interface KanjiExampleDto {
  word: string;
  reading: string;
  romaji: string;
  meaningId: string;
  readingType: KanjiExampleReadingType;
}

export interface KanjiDetailData extends KanjiSummaryDto {
  mnemonicId?: string;
  examples: KanjiExampleDto[];
}

export interface KanjiListData {
  items: KanjiSummaryDto[];
}

// --- SRS ---

export const SRS_GRADES = ["again", "hard", "good", "easy"] as const;
export type SrsGrade = (typeof SRS_GRADES)[number];

export const SRS_DECK_SOURCES = ["lesson", "kanji_group", "thematic"] as const;
export type SrsDeckSource = (typeof SRS_DECK_SOURCES)[number];

export const addSrsDeckSchema = z
  .object({
    source: z.enum(SRS_DECK_SOURCES),
    ref: z.string().trim().min(1).max(48),
  })
  .refine(
    (val) => {
      if (val.source === "lesson") {
        const n = Number(val.ref);
        return Number.isInteger(n) && n >= 1 && n <= 25;
      }
      if (val.source === "kanji_group") {
        return (KANJI_GROUPS as readonly string[]).includes(val.ref);
      }
      return /^[a-z0-9-]+$/.test(val.ref);
    },
    {
      message:
        "Ref tidak valid (gunakan angka 1..25 untuk lesson, group_key untuk kanji_group, atau slug untuk thematic)",
    }
  );

export type AddSrsDeckInput = z.infer<typeof addSrsDeckSchema>;

export const submitSrsReviewSchema = z.object({
  cardId: z.number().int().positive(),
  grade: z.enum(SRS_GRADES),
});

export type SubmitSrsReviewInput = z.infer<typeof submitSrsReviewSchema>;

export interface AddSrsDeckResponseData {
  addedCount: number;
}

export interface SrsDueCardDto {
  cardId: number;
  itemType: "vocab" | "kanji" | "thematic";
  isNew: boolean;
  front: {
    primary: string;
    secondary: string;
  };
  back: {
    meaningId: string;
    romaji: string;
    detail: string;
  };
}

export interface SrsDueResponseData {
  dueReviewCount: number;
  newAvailableToday: number;
  cards: SrsDueCardDto[];
}

export interface SubmitSrsReviewResponseData {
  cardId: number;
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  dueAt: string;
}
