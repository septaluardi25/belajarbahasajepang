import type {
  GrammarQuestionSeedItem,
  GrammarTopic,
  KanaScript,
  KanaWordSeedItem,
  QuizHistorySort,
  QuizKind,
  StoredQuizQuestion,
} from "@samido/shared";
import type {
  PoolConnection,
  ResultSetHeader,
  RowDataPacket,
} from "mysql2/promise";

import { pool } from "../../db/pool";

export interface KanaWordRow extends RowDataPacket {
  id: number;
  script: KanaScript;
  word: string;
  romaji: string;
  meaning_id: string;
  level: number;
}

export interface QuizSessionRow extends RowDataPacket {
  id: number;
  user_id: number;
  kind: QuizKind;
  config_json: unknown;
  questions_json: unknown;
  total: number;
  correct: number;
  started_at: Date | string;
  finished_at: Date | string | null;
  duration_seconds: number | null;
}

export interface QuizAnswerRow extends RowDataPacket {
  id: number;
  session_id: number;
  question_index: number;
  user_answer: string;
  is_correct: number;
  answered_at: Date | string;
}

export async function upsertKanaWordSeedItems(
  conn: PoolConnection,
  items: KanaWordSeedItem[]
): Promise<number> {
  let count = 0;
  for (const item of items) {
    await conn.execute(
      `INSERT INTO kana_words (script, word, romaji, meaning_id, level)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         romaji = VALUES(romaji),
         meaning_id = VALUES(meaning_id),
         level = VALUES(level)`,
      [item.script, item.word, item.romaji, item.meaning_id, item.level]
    );
    count++;
  }
  return count;
}

export interface GrammarQuestionRow extends RowDataPacket {
  id: number;
  lesson_id: number;
  chapter: number;
  point_id: number | null;
  topic: GrammarTopic;
  type: "particle" | "conjugation" | "reorder" | "mcq";
  prompt_json: unknown;
  options_json: unknown;
  answer_json: unknown;
  explanation: string;
}

export async function upsertGrammarQuestionSeedItems(
  conn: PoolConnection,
  items: GrammarQuestionSeedItem[]
): Promise<number> {
  // Group by chapter so each seeded chapter replaces its bank deterministically without duplicates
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
    await conn.execute(`DELETE FROM grammar_questions WHERE lesson_id = ?`, [
      lessonId,
    ]);
  }

  let count = 0;
  for (const item of items) {
    const lessonId = chapterToLessonId.get(item.chapter)!;
    await conn.execute(
      `INSERT INTO grammar_questions (
         lesson_id, point_id, topic, type, prompt_json, options_json, answer_json, explanation
       )
       VALUES (?, NULL, ?, ?, ?, ?, ?, ?)`,
      [
        lessonId,
        item.topic,
        item.type,
        JSON.stringify(item.prompt_json),
        item.options_json ? JSON.stringify(item.options_json) : null,
        JSON.stringify(item.answer_json),
        item.explanation,
      ]
    );
    count++;
  }

  return count;
}

export async function findGrammarQuestionsByChapters(
  chapters: number[]
): Promise<GrammarQuestionRow[]> {
  if (chapters.length === 0) return [];
  const placeholders = chapters.map(() => "?").join(", ");
  const [rows] = await pool.query<GrammarQuestionRow[]>(
    `SELECT gq.id, gq.lesson_id, gl.chapter, gq.point_id, gq.topic, gq.type, gq.prompt_json, gq.options_json, gq.answer_json, gq.explanation
     FROM grammar_questions gq
     INNER JOIN grammar_lessons gl ON gl.id = gq.lesson_id
     WHERE gl.chapter IN (${placeholders})
     ORDER BY gq.id ASC`,
    chapters
  );
  return rows;
}

export async function findGrammarQuestionsByTopic(
  topic: GrammarTopic
): Promise<GrammarQuestionRow[]> {
  const [rows] = await pool.execute<GrammarQuestionRow[]>(
    `SELECT gq.id, gq.lesson_id, gl.chapter, gq.point_id, gq.topic, gq.type, gq.prompt_json, gq.options_json, gq.answer_json, gq.explanation
     FROM grammar_questions gq
     INNER JOIN grammar_lessons gl ON gl.id = gq.lesson_id
     WHERE gq.topic = ?
     ORDER BY gq.id ASC`,
    [topic]
  );
  return rows;
}

export async function findKanaWordsByScriptAndLevel(
  script: KanaScript,
  level: number
): Promise<KanaWordRow[]> {
  const [rows] = await pool.execute<KanaWordRow[]>(
    `SELECT id, script, word, romaji, meaning_id, level
     FROM kana_words
     WHERE script = ? AND level = ?
     ORDER BY id ASC`,
    [script, level]
  );
  return rows;
}

export async function createQuizSession(params: {
  userId: number;
  kind: QuizKind;
  config: Record<string, unknown>;
  questions: StoredQuizQuestion[];
}): Promise<number> {
  const [res] = await pool.execute<ResultSetHeader>(
    `INSERT INTO quiz_sessions (user_id, kind, config_json, questions_json, total, correct)
     VALUES (?, ?, ?, ?, ?, 0)`,
    [
      params.userId,
      params.kind,
      JSON.stringify(params.config),
      JSON.stringify(params.questions),
      params.questions.length,
    ]
  );
  return Number(res.insertId);
}

export async function findQuizSessionByIdAndUser(
  sessionId: number,
  userId: number
): Promise<QuizSessionRow | null> {
  const [rows] = await pool.execute<QuizSessionRow[]>(
    `SELECT id, user_id, kind, config_json, questions_json, total, correct, started_at, finished_at, duration_seconds
     FROM quiz_sessions
     WHERE id = ? AND user_id = ?
     LIMIT 1`,
    [sessionId, userId]
  );
  return rows[0] ?? null;
}

export async function findQuizAnswer(
  conn: PoolConnection,
  sessionId: number,
  questionIndex: number
): Promise<QuizAnswerRow | null> {
  const [rows] = await conn.execute<QuizAnswerRow[]>(
    `SELECT id, session_id, question_index, user_answer, is_correct, answered_at
     FROM quiz_answers
     WHERE session_id = ? AND question_index = ?
     LIMIT 1`,
    [sessionId, questionIndex]
  );
  return rows[0] ?? null;
}

export async function insertQuizAnswerAndIncrementScore(
  conn: PoolConnection,
  params: {
    sessionId: number;
    questionIndex: number;
    userAnswer: string;
    isCorrect: boolean;
  }
): Promise<void> {
  await conn.execute(
    `INSERT INTO quiz_answers (session_id, question_index, user_answer, is_correct)
     VALUES (?, ?, ?, ?)`,
    [
      params.sessionId,
      params.questionIndex,
      params.userAnswer,
      params.isCorrect ? 1 : 0,
    ]
  );

  if (params.isCorrect) {
    await conn.execute(
      `UPDATE quiz_sessions
       SET correct = correct + 1
       WHERE id = ?`,
      [params.sessionId]
    );
  }
}

export async function findQuizAnswersBySession(
  sessionId: number
): Promise<QuizAnswerRow[]> {
  const [rows] = await pool.execute<QuizAnswerRow[]>(
    `SELECT id, session_id, question_index, user_answer, is_correct, answered_at
     FROM quiz_answers
     WHERE session_id = ?
     ORDER BY question_index ASC`,
    [sessionId]
  );
  return rows;
}

export async function markQuizSessionFinished(
  sessionId: number,
  userId: number
): Promise<void> {
  await pool.execute(
    `UPDATE quiz_sessions
     SET
       correct = (
         SELECT COALESCE(SUM(is_correct), 0)
         FROM quiz_answers
         WHERE session_id = ?
       ),
       finished_at = COALESCE(finished_at, NOW()),
       duration_seconds = COALESCE(
         duration_seconds,
         GREATEST(1, TIMESTAMPDIFF(SECOND, started_at, NOW()))
       )
     WHERE id = ? AND user_id = ?`,
    [sessionId, sessionId, userId]
  );
}

export async function findFinishedQuizHistory(params: {
  userId: number;
  kind?: QuizKind;
  page: number;
  pageSize: number;
  sort: QuizHistorySort;
}): Promise<{ rows: QuizSessionRow[]; totalItems: number }> {
  const whereClauses = ["user_id = ?", "finished_at IS NOT NULL"];
  const whereParams: Array<number | string> = [params.userId];

  if (params.kind) {
    whereClauses.push("kind = ?");
    whereParams.push(params.kind);
  }

  const whereSql = whereClauses.join(" AND ");

  const [countRows] = await pool.execute<RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM quiz_sessions WHERE ${whereSql}`,
    whereParams
  );
  const totalItems = Number(countRows[0]?.total ?? 0);

  const sortMap: Record<QuizHistorySort, string> = {
    date_desc: "finished_at DESC, id DESC",
    date_asc: "finished_at ASC, id ASC",
    score_desc: "(correct / NULLIF(total, 0)) DESC, finished_at DESC, id DESC",
    score_asc: "(correct / NULLIF(total, 0)) ASC, finished_at DESC, id DESC",
  };
  const orderBySql = sortMap[params.sort] ?? sortMap.date_desc;

  const page = Number(params.page) || 1;
  const pageSize = Number(params.pageSize) || 10;
  const offset = (page - 1) * pageSize;

  const [rows] = await pool.query<QuizSessionRow[]>(
    `SELECT id, user_id, kind, config_json, total, correct, started_at, finished_at, duration_seconds
     FROM quiz_sessions
     WHERE ${whereSql}
     ORDER BY ${orderBySql}
     LIMIT ? OFFSET ?`,
    [...whereParams, pageSize, offset]
  );

  return { rows, totalItems };
}
