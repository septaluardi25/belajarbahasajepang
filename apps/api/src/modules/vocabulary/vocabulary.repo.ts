import type {
  VocabPartOfSpeech,
  VocabularyItemDto,
  VocabularySeedItem,
} from "@samido/shared";
import type { PoolConnection, RowDataPacket } from "mysql2/promise";

import { pool } from "../../db/pool";

export interface VocabularyRow extends RowDataPacket {
  id: number;
  lesson_id: number;
  kana: string;
  kanji: string | null;
  romaji: string;
  meaning_id: string;
  part_of_speech: VocabPartOfSpeech;
  sort_order: number;
}

export async function upsertVocabularySeedItems(
  conn: PoolConnection,
  items: VocabularySeedItem[]
): Promise<number> {
  const chapters = Array.from(new Set(items.map((i) => i.chapter)));
  const chapterToLessonId = new Map<number, number>();

  for (const ch of chapters) {
    const [rows] = await conn.execute<RowDataPacket[]>(
      `SELECT id FROM grammar_lessons WHERE chapter = ? LIMIT 1`,
      [ch]
    );
    const lessonId = rows[0]?.id ? Number(rows[0].id) : null;
    if (!lessonId) {
      throw new Error(
        `Lesson untuk Bab ${ch} belum ada di tabel grammar_lessons.`
      );
    }
    chapterToLessonId.set(ch, lessonId);
  }

  let count = 0;
  for (const item of items) {
    const lessonId = chapterToLessonId.get(item.chapter)!;

    if (item.kanji === null) {
      // Handle MySQL NULL != NULL in UNIQUE KEY cleanly while preserving IDs
      const [existing] = await conn.execute<RowDataPacket[]>(
        `SELECT id FROM vocabulary WHERE lesson_id = ? AND kana = ? AND kanji IS NULL LIMIT 1`,
        [lessonId, item.kana]
      );
      if (existing[0]?.id) {
        await conn.execute(
          `UPDATE vocabulary
           SET romaji = ?, meaning_id = ?, part_of_speech = ?, sort_order = ?
           WHERE id = ?`,
          [
            item.romaji,
            item.meaning_id,
            item.part_of_speech,
            item.sort_order,
            Number(existing[0].id),
          ]
        );
      } else {
        await conn.execute(
          `INSERT INTO vocabulary (lesson_id, kana, kanji, romaji, meaning_id, part_of_speech, sort_order)
           VALUES (?, ?, NULL, ?, ?, ?, ?)`,
          [
            lessonId,
            item.kana,
            item.romaji,
            item.meaning_id,
            item.part_of_speech,
            item.sort_order,
          ]
        );
      }
    } else {
      await conn.execute(
        `INSERT INTO vocabulary (lesson_id, kana, kanji, romaji, meaning_id, part_of_speech, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           romaji = VALUES(romaji),
           meaning_id = VALUES(meaning_id),
           part_of_speech = VALUES(part_of_speech),
           sort_order = VALUES(sort_order)`,
        [
          lessonId,
          item.kana,
          item.kanji,
          item.romaji,
          item.meaning_id,
          item.part_of_speech,
          item.sort_order,
        ]
      );
    }
    count++;
  }

  return count;
}

export async function findVocabularyByChapter(
  chapter: number
): Promise<{ lessonId: number; items: VocabularyItemDto[] } | null> {
  const [lessonRows] = await pool.execute<RowDataPacket[]>(
    `SELECT id FROM grammar_lessons WHERE chapter = ? LIMIT 1`,
    [chapter]
  );
  const lessonId = lessonRows[0]?.id ? Number(lessonRows[0].id) : null;
  if (!lessonId) return null;

  const [rows] = await pool.execute<VocabularyRow[]>(
    `SELECT id, lesson_id, kana, kanji, romaji, meaning_id, part_of_speech, sort_order
     FROM vocabulary
     WHERE lesson_id = ?
     ORDER BY sort_order ASC, id ASC`,
    [lessonId]
  );

  return {
    lessonId,
    items: rows.map((r) => ({
      id: Number(r.id),
      lessonId: Number(r.lesson_id),
      kana: r.kana,
      kanji: r.kanji,
      romaji: r.romaji,
      meaningId: r.meaning_id,
      partOfSpeech: r.part_of_speech,
    })),
  };
}

export async function isVocabLessonInSrsDeck(
  userId: number,
  lessonId: number
): Promise<boolean> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT 1 AS found
     FROM srs_cards sc
     INNER JOIN vocabulary v ON v.id = sc.item_id
     WHERE sc.user_id = ? AND sc.item_type = 'vocab' AND v.lesson_id = ?
     LIMIT 1`,
    [userId, lessonId]
  );
  return rows.length > 0;
}
