import {
  GOJUON_ROW_KEYS,
  type ProgressArea,
  type RecentQuizSummaryDto,
} from "@samido/shared";
import type { RowDataPacket } from "mysql2/promise";
import { pool } from "../../db/pool";
import {
  countNewCardsReviewedTodayWib,
  getUserDailyNewCardLimit,
} from "../srs/srs.repo";

const GOJUON_ROW_SET = new Set<string>(GOJUON_ROW_KEYS);

export async function setLessonProgress(params: {
  userId: number;
  area: ProgressArea;
  refKey: string;
  completed: boolean;
}): Promise<void> {
  if (params.completed) {
    await pool.execute(
      `INSERT INTO lesson_progress (user_id, area, ref_key, completed_at)
       VALUES (?, ?, ?, UTC_TIMESTAMP())
       ON DUPLICATE KEY UPDATE completed_at = UTC_TIMESTAMP()`,
      [params.userId, params.area, params.refKey],
    );
  } else {
    await pool.execute(
      `DELETE FROM lesson_progress
       WHERE user_id = ? AND area = ? AND ref_key = ?`,
      [params.userId, params.area, params.refKey],
    );
  }
}

export interface RawProgressSummary {
  hiraganaRowsCompleted: number;
  hiraganaRowsTotal: number;
  katakanaRowsCompleted: number;
  katakanaRowsTotal: number;
  grammarChaptersCompleted: number;
  grammarChaptersTotal: number;
  nextGrammarChapter: number;
  srsDueCount: number;
  srsTotalCards: number;
  recentQuizzes: RecentQuizSummaryDto[];
}

export async function fetchRawProgressSummary(
  userId: number,
): Promise<RawProgressSummary> {
  const [
    [progressRows],
    [grammarTotalRows],
    [srsCountRows],
    dailyLimit,
    newReviewedToday,
    [recentQuizRows],
  ] = await Promise.all([
    pool.execute<RowDataPacket[]>(
      `SELECT area, ref_key
       FROM lesson_progress
       WHERE user_id = ?`,
      [userId],
    ),
    pool.execute<RowDataPacket[]>(
      `SELECT COUNT(*) AS total FROM grammar_lessons`,
    ),
    pool.execute<RowDataPacket[]>(
      `SELECT
         COUNT(*) AS total_cards,
         SUM(CASE WHEN first_reviewed_at IS NOT NULL AND due_at <= UTC_TIMESTAMP() THEN 1 ELSE 0 END) AS due_review_count,
         SUM(CASE WHEN first_reviewed_at IS NULL THEN 1 ELSE 0 END) AS unreviewed_new_count
       FROM srs_cards
       WHERE user_id = ?`,
      [userId],
    ),
    getUserDailyNewCardLimit(userId),
    countNewCardsReviewedTodayWib(userId),
    pool.execute<RowDataPacket[]>(
      `SELECT id, kind, correct, total, finished_at
       FROM quiz_sessions
       WHERE user_id = ? AND finished_at IS NOT NULL
       ORDER BY finished_at DESC, id DESC
       LIMIT 5`,
      [userId],
    ),
  ]);

  const hiraganaRowsTotal = GOJUON_ROW_KEYS.length; // 11
  const katakanaRowsTotal = GOJUON_ROW_KEYS.length; // 11
  const grammarChaptersTotal = Number(grammarTotalRows[0]?.total ?? 25) || 25;

  const completedHiragana = new Set<string>();
  const completedKatakana = new Set<string>();
  const completedChapters = new Set<number>();

  for (const row of progressRows) {
    const area = String(row.area);
    const refKey = String(row.ref_key);

    if (area === "kana_row") {
      if (refKey.startsWith("hiragana:")) {
        const key = refKey.slice("hiragana:".length);
        if (GOJUON_ROW_SET.has(key)) {
          completedHiragana.add(key);
        }
      } else if (refKey.startsWith("katakana:")) {
        const key = refKey.slice("katakana:".length);
        if (GOJUON_ROW_SET.has(key)) {
          completedKatakana.add(key);
        }
      }
    } else if (area === "grammar_chapter" && refKey.startsWith("chapter:")) {
      const ch = Number(refKey.slice("chapter:".length));
      if (Number.isInteger(ch) && ch >= 1 && ch <= grammarChaptersTotal) {
        completedChapters.add(ch);
      }
    }
  }

  let nextGrammarChapter = grammarChaptersTotal;
  for (let ch = 1; ch <= grammarChaptersTotal; ch++) {
    if (!completedChapters.has(ch)) {
      nextGrammarChapter = ch;
      break;
    }
  }

  const srsTotalCards = Number(srsCountRows[0]?.total_cards ?? 0);
  const dueReviewCount = Number(srsCountRows[0]?.due_review_count ?? 0);
  const unreviewedNewCount = Number(srsCountRows[0]?.unreviewed_new_count ?? 0);
  const remainingNewQuotaToday = Math.max(0, dailyLimit - newReviewedToday);
  const dueNewCount = Math.min(unreviewedNewCount, remainingNewQuotaToday);
  const srsDueCount = dueReviewCount + dueNewCount;

  const recentQuizzes: RecentQuizSummaryDto[] = recentQuizRows.map((row) => {
    const correct = Number(row.correct ?? 0);
    const total = Number(row.total ?? 0);
    const scorePercent = total > 0 ? Math.round((correct / total) * 100) : 0;
    return {
      sessionId: Number(row.id),
      kind: row.kind === "grammar" ? "grammar" : "kana",
      scorePercent,
      finishedAt:
        row.finished_at instanceof Date
          ? row.finished_at.toISOString()
          : new Date(String(row.finished_at)).toISOString(),
    };
  });

  return {
    hiraganaRowsCompleted: completedHiragana.size,
    hiraganaRowsTotal,
    katakanaRowsCompleted: completedKatakana.size,
    katakanaRowsTotal,
    grammarChaptersCompleted: completedChapters.size,
    grammarChaptersTotal,
    nextGrammarChapter,
    srsDueCount,
    srsTotalCards,
    recentQuizzes,
  };
}
