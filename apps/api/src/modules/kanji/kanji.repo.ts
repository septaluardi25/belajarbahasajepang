import type {
  KanjiDetailData,
  KanjiExampleDto,
  KanjiExampleReadingType,
  KanjiGroup,
  KanjiSeedItem,
  KanjiSummaryDto,
} from "@samido/shared";
import type { PoolConnection, RowDataPacket } from "mysql2/promise";

import { pool } from "../../db/pool";

export interface KanjiRow extends RowDataPacket {
  id: number;
  character: string;
  meaning_id: string;
  onyomi_json: unknown;
  kunyomi_json: unknown;
  stroke_count: number;
  jlpt: number;
  group_key: KanjiGroup;
  kanjivg_file: string;
  sort_order: number;
}

export interface KanjiExampleRow extends RowDataPacket {
  id: number;
  kanji_id: number;
  word: string;
  reading: string;
  romaji: string;
  meaning_id: string;
  reading_type: KanjiExampleReadingType;
}

function parseStringArray(raw: unknown): string[] {
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw) as unknown;
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }
  return Array.isArray(raw) ? raw.map(String) : [];
}

function mapKanjiSummary(row: KanjiRow): KanjiSummaryDto {
  return {
    id: Number(row.id),
    character: row.character,
    meaningId: row.meaning_id,
    onyomi: parseStringArray(row.onyomi_json),
    kunyomi: parseStringArray(row.kunyomi_json),
    strokeCount: Number(row.stroke_count),
    groupKey: row.group_key,
    kanjivgFile: row.kanjivg_file,
  };
}

export async function upsertKanjiSeedItems(
  conn: PoolConnection,
  items: KanjiSeedItem[]
): Promise<number> {
  let count = 0;

  for (const item of items) {
    await conn.execute(
      `INSERT INTO kanji (
         \`character\`, meaning_id, onyomi_json, kunyomi_json, stroke_count, jlpt, group_key, kanjivg_file, sort_order
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         meaning_id = VALUES(meaning_id),
         onyomi_json = VALUES(onyomi_json),
         kunyomi_json = VALUES(kunyomi_json),
         stroke_count = VALUES(stroke_count),
         jlpt = VALUES(jlpt),
         group_key = VALUES(group_key),
         kanjivg_file = VALUES(kanjivg_file),
         sort_order = VALUES(sort_order)`,
      [
        item.character,
        item.meaning_id,
        JSON.stringify(item.onyomi),
        JSON.stringify(item.kunyomi),
        item.stroke_count,
        item.jlpt,
        item.group_key,
        item.kanjivg_file,
        item.sort_order,
      ]
    );

    const [idRows] = await conn.execute<RowDataPacket[]>(
      `SELECT id FROM kanji WHERE \`character\` = ? LIMIT 1`,
      [item.character]
    );
    const kanjiId = Number(idRows[0]?.id);

    await conn.execute(`DELETE FROM kanji_examples WHERE kanji_id = ?`, [
      kanjiId,
    ]);

    for (const ex of item.examples) {
      await conn.execute(
        `INSERT INTO kanji_examples (kanji_id, word, reading, romaji, meaning_id, reading_type)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          kanjiId,
          ex.word,
          ex.reading,
          ex.romaji,
          ex.meaning_id,
          ex.reading_type,
        ]
      );
    }

    count++;
  }

  return count;
}

export async function findKanjiList(
  group?: KanjiGroup
): Promise<KanjiSummaryDto[]> {
  if (group) {
    const [rows] = await pool.execute<KanjiRow[]>(
      `SELECT id, \`character\`, meaning_id, onyomi_json, kunyomi_json, stroke_count, jlpt, group_key, kanjivg_file, sort_order
       FROM kanji
       WHERE group_key = ?
       ORDER BY sort_order ASC, id ASC`,
      [group]
    );
    return rows.map(mapKanjiSummary);
  }

  const [rows] = await pool.execute<KanjiRow[]>(
    `SELECT id, \`character\`, meaning_id, onyomi_json, kunyomi_json, stroke_count, jlpt, group_key, kanjivg_file, sort_order
     FROM kanji
     ORDER BY sort_order ASC, id ASC`
  );
  return rows.map(mapKanjiSummary);
}

export async function findKanjiDetailByChar(
  char: string
): Promise<KanjiDetailData | null> {
  const [rows] = await pool.execute<KanjiRow[]>(
    `SELECT id, \`character\`, meaning_id, onyomi_json, kunyomi_json, stroke_count, jlpt, group_key, kanjivg_file, sort_order
     FROM kanji
     WHERE \`character\` = ?
     LIMIT 1`,
    [char]
  );

  const row = rows[0];
  if (!row) return null;

  const [exampleRows] = await pool.execute<KanjiExampleRow[]>(
    `SELECT id, kanji_id, word, reading, romaji, meaning_id, reading_type
     FROM kanji_examples
     WHERE kanji_id = ?
     ORDER BY id ASC`,
    [Number(row.id)]
  );

  const examples: KanjiExampleDto[] = exampleRows.map((ex) => ({
    word: ex.word,
    reading: ex.reading,
    romaji: ex.romaji,
    meaningId: ex.meaning_id,
    readingType: ex.reading_type,
  }));

  return {
    ...mapKanjiSummary(row),
    examples,
  };
}
