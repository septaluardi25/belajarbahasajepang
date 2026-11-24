import type { SrsDeckSource, SrsDueCardDto } from "@samido/shared";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";

import { pool } from "../../db/pool";

export interface SrsCardRow extends RowDataPacket {
  id: number;
  user_id: number;
  item_type: "vocab" | "kanji";
  item_id: number;
  ease_factor: string | number;
  interval_days: number;
  repetitions: number;
  due_at: Date | string;
  first_reviewed_at: Date | string | null;
  last_reviewed_at: Date | string | null;
}

const POS_LABELS: Record<string, string> = {
  noun: "Kata Benda",
  verb_1: "Verba Grup I (Godan)",
  verb_2: "Verba Grup II (Ichidan)",
  verb_3: "Verba Grup III (Tidak Beraturan)",
  i_adj: "Kata Sifat-i",
  na_adj: "Kata Sifat-na",
  adverb: "Kata Keterangan",
  expression: "Ungkapan",
  particle: "Partikel",
};

function parseJsonStringArray(raw: unknown): string[] {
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

export async function addSrsDeckCards(params: {
  userId: number;
  source: SrsDeckSource;
  ref: string;
}): Promise<number> {
  if (params.source === "lesson") {
    const chapter = Number(params.ref);
    const [res] = await pool.execute<ResultSetHeader>(
      `INSERT IGNORE INTO srs_cards (user_id, item_type, item_id, due_at)
       SELECT ?, 'vocab', v.id, UTC_TIMESTAMP()
       FROM vocabulary v
       INNER JOIN grammar_lessons gl ON gl.id = v.lesson_id
       WHERE gl.chapter = ?`,
      [params.userId, chapter]
    );
    return Number(res.affectedRows);
  }

  const [res] = await pool.execute<ResultSetHeader>(
    `INSERT IGNORE INTO srs_cards (user_id, item_type, item_id, due_at)
     SELECT ?, 'kanji', k.id, UTC_TIMESTAMP()
     FROM kanji k
     WHERE k.group_key = ?`,
    [params.userId, params.ref]
  );
  return Number(res.affectedRows);
}

export async function getUserDailyNewCardLimit(userId: number): Promise<number> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT daily_new_cards FROM users WHERE id = ? LIMIT 1`,
    [userId]
  );
  return Number(rows[0]?.daily_new_cards ?? 10);
}

/**
 * Menghitung jumlah kartu baru yang pertama kali direview pada HARI INI (WIB / UTC+7).
 */
export async function countNewCardsReviewedTodayWib(
  userId: number
): Promise<number> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT COUNT(*) AS cnt
     FROM srs_cards
     WHERE user_id = ?
       AND first_reviewed_at IS NOT NULL
       AND DATE(DATE_ADD(first_reviewed_at, INTERVAL 7 HOUR)) = DATE(DATE_ADD(UTC_TIMESTAMP(), INTERVAL 7 HOUR))`,
    [userId]
  );
  return Number(rows[0]?.cnt ?? 0);
}

export async function findDueReviewCards(userId: number): Promise<SrsCardRow[]> {
  const [rows] = await pool.execute<SrsCardRow[]>(
    `SELECT id, user_id, item_type, item_id, ease_factor, interval_days, repetitions, due_at, first_reviewed_at, last_reviewed_at
     FROM srs_cards
     WHERE user_id = ?
       AND first_reviewed_at IS NOT NULL
       AND due_at <= UTC_TIMESTAMP()
     ORDER BY due_at ASC, id ASC`,
    [userId]
  );
  return rows;
}

export async function findNewCardsUpToLimit(
  userId: number,
  limit: number
): Promise<SrsCardRow[]> {
  if (limit <= 0) return [];
  const [rows] = await pool.query<SrsCardRow[]>(
    `SELECT id, user_id, item_type, item_id, ease_factor, interval_days, repetitions, due_at, first_reviewed_at, last_reviewed_at
     FROM srs_cards
     WHERE user_id = ?
       AND first_reviewed_at IS NULL
     ORDER BY created_at ASC, id ASC
     LIMIT ?`,
    [userId, limit]
  );
  return rows;
}

export async function hydrateSrsCards(
  cards: SrsCardRow[]
): Promise<SrsDueCardDto[]> {
  if (cards.length === 0) return [];

  const vocabIds = cards
    .filter((c) => c.item_type === "vocab")
    .map((c) => Number(c.item_id));
  const kanjiIds = cards
    .filter((c) => c.item_type === "kanji")
    .map((c) => Number(c.item_id));

  const vocabMap = new Map<
    number,
    {
      kana: string;
      kanji: string | null;
      romaji: string;
      meaning_id: string;
      part_of_speech: string;
      chapter: number;
    }
  >();

  if (vocabIds.length > 0) {
    const placeholders = vocabIds.map(() => "?").join(", ");
    const [vRows] = await pool.query<RowDataPacket[]>(
      `SELECT v.id, v.kana, v.kanji, v.romaji, v.meaning_id, v.part_of_speech, gl.chapter
       FROM vocabulary v
       INNER JOIN grammar_lessons gl ON gl.id = v.lesson_id
       WHERE v.id IN (${placeholders})`,
      vocabIds
    );
    for (const r of vRows) {
      vocabMap.set(Number(r.id), {
        kana: String(r.kana),
        kanji: r.kanji ? String(r.kanji) : null,
        romaji: String(r.romaji),
        meaning_id: String(r.meaning_id),
        part_of_speech: String(r.part_of_speech),
        chapter: Number(r.chapter),
      });
    }
  }

  const kanjiMap = new Map<
    number,
    {
      character: string;
      meaning_id: string;
      onyomi: string[];
      kunyomi: string[];
      stroke_count: number;
      exampleLine: string;
    }
  >();

  if (kanjiIds.length > 0) {
    const placeholders = kanjiIds.map(() => "?").join(", ");
    const [kRows] = await pool.query<RowDataPacket[]>(
      `SELECT id, \`character\`, meaning_id, onyomi_json, kunyomi_json, stroke_count
       FROM kanji
       WHERE id IN (${placeholders})`,
      kanjiIds
    );

    const [exRows] = await pool.query<RowDataPacket[]>(
      `SELECT kanji_id, word, reading, meaning_id
       FROM kanji_examples
       WHERE kanji_id IN (${placeholders})
       ORDER BY id ASC`,
      kanjiIds
    );

    const firstExByKanji = new Map<number, string>();
    for (const ex of exRows) {
      const kId = Number(ex.kanji_id);
      if (!firstExByKanji.has(kId)) {
        firstExByKanji.set(
          kId,
          `Contoh: ${String(ex.word)} (${String(ex.reading)}) = ${String(ex.meaning_id)}`
        );
      }
    }

    for (const r of kRows) {
      const id = Number(r.id);
      kanjiMap.set(id, {
        character: String(r.character),
        meaning_id: String(r.meaning_id),
        onyomi: parseJsonStringArray(r.onyomi_json),
        kunyomi: parseJsonStringArray(r.kunyomi_json),
        stroke_count: Number(r.stroke_count),
        exampleLine: firstExByKanji.get(id) ?? "",
      });
    }
  }

  const result: SrsDueCardDto[] = [];

  for (const card of cards) {
    const isNew = card.first_reviewed_at === null;
    if (card.item_type === "vocab") {
      const v = vocabMap.get(Number(card.item_id));
      if (!v) continue;
      result.push({
        cardId: Number(card.id),
        itemType: "vocab",
        isNew,
        front: {
          primary: v.kanji ?? v.kana,
          secondary: v.kanji ? v.kana : `Bab ${v.chapter}`,
        },
        back: {
          meaningId: v.meaning_id,
          romaji: v.romaji,
          detail: `${POS_LABELS[v.part_of_speech] ?? v.part_of_speech} • Bab ${v.chapter}`,
        },
      });
    } else {
      const k = kanjiMap.get(Number(card.item_id));
      if (!k) continue;
      result.push({
        cardId: Number(card.id),
        itemType: "kanji",
        isNew,
        front: {
          primary: k.character,
          secondary: `${k.stroke_count} goresan`,
        },
        back: {
          meaningId: k.meaning_id,
          romaji: `ON: ${k.onyomi.join(", ") || "—"} · KUN: ${k.kunyomi.join(", ") || "—"}`,
          detail: k.exampleLine,
        },
      });
    }
  }

  return result;
}

export async function findSrsCardByIdAndUser(
  cardId: number,
  userId: number
): Promise<SrsCardRow | null> {
  const [rows] = await pool.execute<SrsCardRow[]>(
    `SELECT id, user_id, item_type, item_id, ease_factor, interval_days, repetitions, due_at, first_reviewed_at, last_reviewed_at
     FROM srs_cards
     WHERE id = ? AND user_id = ?
     LIMIT 1`,
    [cardId, userId]
  );
  return rows[0] ?? null;
}

export async function updateSrsCardSchedule(params: {
  cardId: number;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  dueAt: Date;
}): Promise<void> {
  await pool.execute(
    `UPDATE srs_cards
     SET
       ease_factor = ?,
       interval_days = ?,
       repetitions = ?,
       due_at = ?,
       first_reviewed_at = COALESCE(first_reviewed_at, UTC_TIMESTAMP()),
       last_reviewed_at = UTC_TIMESTAMP()
     WHERE id = ?`,
    [
      params.easeFactor,
      params.intervalDays,
      params.repetitions,
      params.dueAt,
      params.cardId,
    ]
  );
}
