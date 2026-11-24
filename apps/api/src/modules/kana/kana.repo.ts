import type { PoolConnection, RowDataPacket } from "mysql2/promise";
import type {
  KanaCategory,
  KanaDetailData,
  KanaExampleDto,
  KanaListItem,
  KanaScript,
  KanaSeedItem,
} from "@samido/shared";
import { pool } from "../../db/pool";

export interface KanaRow extends RowDataPacket {
  id: number;
  script: KanaScript;
  char: string;
  romaji: string;
  row_key: string;
  col_key: string;
  category: KanaCategory;
  counterpart_char: string | null;
  confusion_note: string | null;
  examples_json: unknown;
  sort_order: number;
}

function parseExamplesJson(raw: unknown): KanaExampleDto[] {
  const arr =
    typeof raw === "string"
      ? (JSON.parse(raw) as unknown[])
      : Array.isArray(raw)
        ? raw
        : [];
  return arr
    .filter(
      (item): item is { word: string; romaji: string; meaning_id: string } =>
        typeof item === "object" &&
        item !== null &&
        "word" in item &&
        "romaji" in item &&
        "meaning_id" in item,
    )
    .map((item) => ({
      word: String(item.word),
      romaji: String(item.romaji),
      meaningId: String(item.meaning_id),
    }));
}

export async function findKanaByScript(
  script: KanaScript,
): Promise<KanaListItem[]> {
  const [rows] = await pool.execute<KanaRow[]>(
    `SELECT id, script, \`char\`, romaji, row_key, col_key, category, counterpart_char, confusion_note, sort_order
     FROM kana
     WHERE script = ?
     ORDER BY sort_order ASC`,
    [script],
  );

  return rows.map((row) => ({
    id: Number(row.id),
    script: row.script,
    char: row.char,
    romaji: row.romaji,
    rowKey: row.row_key,
    colKey: row.col_key,
    category: row.category,
    counterpartChar: row.counterpart_char,
    hasConfusionNote: Boolean(row.confusion_note),
    sortOrder: Number(row.sort_order),
  }));
}

export async function findKanaByScriptAndChar(
  script: KanaScript,
  char: string,
): Promise<KanaDetailData | null> {
  const [rows] = await pool.execute<KanaRow[]>(
    `SELECT id, script, \`char\`, romaji, row_key, col_key, category, counterpart_char, confusion_note, examples_json, sort_order
     FROM kana
     WHERE script = ? AND \`char\` = ?
     LIMIT 1`,
    [script, char],
  );

  const row = rows[0];
  if (!row) {
    return null;
  }

  return {
    id: Number(row.id),
    script: row.script,
    char: row.char,
    romaji: row.romaji,
    rowKey: row.row_key,
    colKey: row.col_key,
    category: row.category,
    counterpartChar: row.counterpart_char,
    confusionNote: row.confusion_note,
    examples: parseExamplesJson(row.examples_json),
  };
}

export async function findCompletedKanaRows(
  userId: number,
  script: KanaScript,
): Promise<string[]> {
  const prefix = `${script}:`;
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT ref_key
     FROM lesson_progress
     WHERE user_id = ? AND area = 'kana_row' AND ref_key LIKE ?`,
    [userId, `${prefix}%`],
  );

  return rows.map((r) => String(r.ref_key).slice(prefix.length));
}

export async function upsertKanaSeedItems(
  conn: PoolConnection,
  items: KanaSeedItem[],
): Promise<number> {
  let count = 0;
  for (const item of items) {
    await conn.execute(
      `INSERT INTO kana (
         script, \`char\`, romaji, row_key, col_key, category,
         counterpart_char, confusion_note, examples_json, sort_order
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         romaji = VALUES(romaji),
         row_key = VALUES(row_key),
         col_key = VALUES(col_key),
         category = VALUES(category),
         counterpart_char = VALUES(counterpart_char),
         confusion_note = VALUES(confusion_note),
         examples_json = VALUES(examples_json),
         sort_order = VALUES(sort_order)`,
      [
        item.script,
        item.char,
        item.romaji,
        item.row_key,
        item.col_key,
        item.category,
        item.counterpart_char,
        item.confusion_note,
        JSON.stringify(item.examples),
        item.sort_order,
      ],
    );
    count++;
  }
  return count;
}
