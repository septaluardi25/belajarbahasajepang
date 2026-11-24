import { z } from "zod";
import { KANA_CATEGORIES, KANA_SCRIPTS } from "../constants/index";

export const kanaQuerySchema = z.object({
  script: z.enum(KANA_SCRIPTS, {
    message: "Query script harus bernilai 'hiragana' atau 'katakana'",
  }),
});

export type KanaQueryInput = z.infer<typeof kanaQuerySchema>;

export const kanaDetailParamsSchema = z.object({
  script: z.enum(KANA_SCRIPTS, {
    message: "Parameter script harus bernilai 'hiragana' atau 'katakana'",
  }),
  char: z.string().trim().min(1).max(8),
});

export type KanaDetailParams = z.infer<typeof kanaDetailParamsSchema>;

export const kanaSeedExampleSchema = z.object({
  word: z.string().min(1),
  romaji: z.string().min(1),
  meaning_id: z.string().min(1),
});

export const kanaSeedItemSchema = z.object({
  script: z.enum(KANA_SCRIPTS),
  char: z.string().min(1).max(8),
  romaji: z.string().min(1).max(16),
  row_key: z.string().min(1).max(16),
  col_key: z.string().min(1).max(8),
  category: z.enum(KANA_CATEGORIES),
  counterpart_char: z.string().min(1).max(8).nullable(),
  confusion_note: z.string().max(500).nullable(),
  examples: z.array(kanaSeedExampleSchema).min(2),
  sort_order: z.number().int().positive(),
});

export const kanaSeedListSchema = z.array(kanaSeedItemSchema).min(92);

export type KanaSeedItem = z.infer<typeof kanaSeedItemSchema>;

export interface KanaListItem {
  id: number;
  script: (typeof KANA_SCRIPTS)[number];
  char: string;
  romaji: string;
  rowKey: string;
  colKey: string;
  category: (typeof KANA_CATEGORIES)[number];
  counterpartChar: string | null;
  hasConfusionNote: boolean;
  sortOrder: number;
}

export interface KanaListData {
  script: (typeof KANA_SCRIPTS)[number];
  completedRows: string[];
  items: KanaListItem[];
}

export interface KanaExampleDto {
  word: string;
  romaji: string;
  meaningId: string;
}

export interface KanaDetailData {
  id: number;
  script: (typeof KANA_SCRIPTS)[number];
  char: string;
  romaji: string;
  rowKey: string;
  colKey: string;
  category: (typeof KANA_CATEGORIES)[number];
  counterpartChar: string | null;
  confusionNote: string | null;
  examples: KanaExampleDto[];
}
