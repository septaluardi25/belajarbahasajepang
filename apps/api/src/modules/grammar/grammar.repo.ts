import type {
  GrammarContentBlock,
  GrammarLessonSeedItem,
  GrammarPointDto,
  GrammarTopic,
} from "@samido/shared";
import type {
  PoolConnection,
  ResultSetHeader,
  RowDataPacket,
} from "mysql2/promise";

import { pool } from "../../db/pool";

export interface GrammarLessonRow extends RowDataPacket {
  id: number;
  chapter: number;
  slug: string;
  title: string;
  summary: string;
  sort_order: number;
}

export interface GrammarPointRow extends RowDataPacket {
  id: number;
  lesson_id: number;
  chapter?: number;
  lesson_title?: string;
  topic: GrammarTopic;
  title: string;
  pattern: string;
  content_json: unknown;
  sort_order: number;
}

function parseContentJson(raw: unknown): GrammarContentBlock[] {
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw) as GrammarContentBlock[];
    } catch {
      return [];
    }
  }
  if (Array.isArray(raw)) {
    return raw as GrammarContentBlock[];
  }
  return [];
}

export async function upsertGrammarLessonSeedItems(
  conn: PoolConnection,
  lessons: GrammarLessonSeedItem[]
): Promise<number> {
  let count = 0;

  for (const lesson of lessons) {
    await conn.execute<ResultSetHeader>(
      `INSERT INTO grammar_lessons (chapter, slug, title, summary, sort_order)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         slug = VALUES(slug),
         title = VALUES(title),
         summary = VALUES(summary),
         sort_order = VALUES(sort_order)`,
      [
        lesson.chapter,
        lesson.slug,
        lesson.title,
        lesson.summary,
        lesson.sort_order,
      ]
    );

    const [lessonRows] = await conn.execute<RowDataPacket[]>(
      `SELECT id FROM grammar_lessons WHERE chapter = ? LIMIT 1`,
      [lesson.chapter]
    );
    const lessonId = Number(lessonRows[0]?.id);

    // Replace points for this lesson deterministically by (lesson_id, sort_order)
    await conn.execute(
      `DELETE FROM grammar_points WHERE lesson_id = ?`,
      [lessonId]
    );

    for (const pt of lesson.points) {
      await conn.execute(
        `INSERT INTO grammar_points (lesson_id, topic, title, pattern, content_json, sort_order)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          lessonId,
          pt.topic,
          pt.title,
          pt.pattern,
          JSON.stringify(pt.content),
          pt.sort_order,
        ]
      );
      count++;
    }
  }

  return count;
}

export async function findAllGrammarLessons(): Promise<GrammarLessonRow[]> {
  const [rows] = await pool.execute<GrammarLessonRow[]>(
    `SELECT id, chapter, slug, title, summary, sort_order
     FROM grammar_lessons
     ORDER BY sort_order ASC, chapter ASC`
  );
  return rows;
}

export async function findGrammarLessonByChapter(
  chapter: number
): Promise<GrammarLessonRow | null> {
  const [rows] = await pool.execute<GrammarLessonRow[]>(
    `SELECT id, chapter, slug, title, summary, sort_order
     FROM grammar_lessons
     WHERE chapter = ?
     LIMIT 1`,
    [chapter]
  );
  return rows[0] ?? null;
}

export async function findGrammarPointsByLessonId(
  lessonId: number
): Promise<GrammarPointDto[]> {
  const [rows] = await pool.execute<GrammarPointRow[]>(
    `SELECT id, lesson_id, topic, title, pattern, content_json, sort_order
     FROM grammar_points
     WHERE lesson_id = ?
     ORDER BY sort_order ASC, id ASC`,
    [lessonId]
  );

  return rows.map((row) => ({
    id: Number(row.id),
    topic: row.topic,
    title: row.title,
    pattern: row.pattern,
    content: parseContentJson(row.content_json),
  }));
}

export async function findGrammarPointsByTopic(
  topic: GrammarTopic
): Promise<GrammarPointDto[]> {
  const [rows] = await pool.execute<GrammarPointRow[]>(
    `SELECT gp.id, gp.lesson_id, gl.chapter, gl.title AS lesson_title, gp.topic, gp.title, gp.pattern, gp.content_json, gp.sort_order
     FROM grammar_points gp
     INNER JOIN grammar_lessons gl ON gl.id = gp.lesson_id
     WHERE gp.topic = ?
     ORDER BY gl.chapter ASC, gp.sort_order ASC`,
    [topic]
  );

  return rows.map((row) => ({
    id: Number(row.id),
    chapter: row.chapter !== undefined ? Number(row.chapter) : undefined,
    lessonTitle: row.lesson_title,
    topic: row.topic,
    title: row.title,
    pattern: row.pattern,
    content: parseContentJson(row.content_json),
  }));
}

export async function findCompletedGrammarChapters(
  userId: number
): Promise<Set<number>> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT ref_key
     FROM lesson_progress
     WHERE user_id = ? AND area = 'grammar_chapter' AND ref_key LIKE 'chapter:%'`,
    [userId]
  );

  const set = new Set<number>();
  for (const r of rows) {
    const num = Number(String(r.ref_key).replace("chapter:", ""));
    if (Number.isInteger(num) && num >= 1 && num <= 25) {
      set.add(num);
    }
  }
  return set;
}
