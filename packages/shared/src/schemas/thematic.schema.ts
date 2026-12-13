import { z } from "zod";
import { THEMATIC_GROUPS, type ThematicGroup } from "../constants/index";

export const THEMATIC_LAYOUTS = ["list", "matrix", "pair-table"] as const;
export type ThematicLayout = (typeof THEMATIC_LAYOUTS)[number];

export const thematicItemSeedSchema = z.object({
  id: z
    .string()
    .min(2)
    .max(64)
    .regex(/^[a-z0-9-]+$/, "ID item tematik harus huruf kecil, angka, dan tanda hubung"),
  kana: z.string().min(1).max(100),
  kanji: z.string().min(1).max(100).nullable(),
  romaji: z.string().min(1).max(140),
  meaning_id: z.string().min(1).max(255),
  sub_group: z.string().min(1).max(100).nullable().default(null),
  pair_polite: z.string().min(1).max(160).nullable().default(null),
  note_id: z.string().min(1).max(300).nullable().default(null),
  is_exception: z.boolean().default(false),
});

export type ThematicItemSeed = z.infer<typeof thematicItemSeedSchema>;

export const thematicLessonSeedSchema = z.object({
  slug: z
    .string()
    .min(2)
    .max(48)
    .regex(/^[a-z0-9-]+$/, "Slug tematik harus format kebab-case"),
  group_key: z.enum(THEMATIC_GROUPS),
  title: z.string().min(2).max(120),
  jp_title: z.string().min(1).max(40),
  summary: z.string().min(10).max(260),
  layout: z.enum(THEMATIC_LAYOUTS),
  tip_md: z.string().min(20).max(2500),
  grammar_ref_chapter: z.number().int().min(1).max(25).nullable(),
  sort_order: z.number().int().positive(),
  items: z.array(thematicItemSeedSchema).min(4),
});

export type ThematicLessonSeed = z.infer<typeof thematicLessonSeedSchema>;

export const thematicLessonSeedListSchema = z
  .array(thematicLessonSeedSchema)
  .min(13);

export interface ThematicItemDto {
  id: string;
  kana: string;
  kanji: string | null;
  romaji: string;
  meaningId: string;
  subGroup: string | null;
  pairPolite: string | null;
  noteId: string | null;
  isException: boolean;
}

export interface ThematicLessonSummaryDto {
  slug: string;
  groupKey: ThematicGroup;
  title: string;
  jpTitle: string;
  summary: string;
  layout: ThematicLayout;
  grammarRefChapter: number | null;
  sortOrder: number;
  itemCount: number;
  isCompleted: boolean;
  inSrsDeck: boolean;
}

export interface ThematicLessonDetailData extends ThematicLessonSummaryDto {
  tipMd: string;
  items: ThematicItemDto[];
}
