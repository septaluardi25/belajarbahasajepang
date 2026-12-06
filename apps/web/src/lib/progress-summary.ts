import {
  GOJUON_ROW_KEYS,
  type NextActionDto,
  type ProgressSummaryData,
  type RecentQuizSummaryDto,
} from "@samido/shared";

import type { LocalQuizSession } from "./quiz-engine";
import { isSameWibDay } from "./sm2";

export interface NextActionInput {
  hiraganaRowsCompleted: number;
  hiraganaRowsTotal: number;
  katakanaRowsCompleted: number;
  katakanaRowsTotal: number;
  srsDueCount: number;
  grammarChaptersCompleted: number;
  grammarChaptersTotal: number;
  nextGrammarChapter: number;
}

export interface LocalSrsCardSummaryInput {
  dueAt: string;
  firstReviewedAt: string | null;
}

export interface ComputeProgressSummaryInput {
  completedKanaRows: readonly string[];
  completedGrammarChapters: readonly number[];
  srsCards: readonly LocalSrsCardSummaryInput[];
  dailyNewCards: number;
  quizSessions: readonly LocalQuizSession[];
  now?: Date;
}

const TOTAL_GOJUON_ROWS = GOJUON_ROW_KEYS.length;
const TOTAL_GRAMMAR_CHAPTERS = 25;
const GOJUON_ROW_SET = new Set<string>(GOJUON_ROW_KEYS);

/**
 * Menentukan rekomendasi langkah berikutnya sesuai urutan prioritas:
 * 1. Hiragana belum selesai → /kana/hiragana
 * 2. Katakana belum selesai → /kana/katakana
 * 3. Ada kartu SRS jatuh tempo hari ini → /hafalan
 * 4. Ada bab tata bahasa belum selesai → /tata-bahasa/<bab_berikutnya>
 * 5. Semua selesai → /tes/tata-bahasa
 */
export function computeNextAction(input: NextActionInput): NextActionDto {
  if (input.hiraganaRowsCompleted < input.hiraganaRowsTotal) {
    const remaining = input.hiraganaRowsTotal - input.hiraganaRowsCompleted;
    if (input.hiraganaRowsCompleted === 0) {
      return {
        title: "Mulai belajar 46 huruf dasar Hiragana",
        description: `Selesaikan ${input.hiraganaRowsTotal} baris Gojūon Hiragana sebagai pondasi membaca bahasa Jepang.`,
        href: "/kana/hiragana",
      };
    }
    return {
      title: `Lanjutkan Hiragana (${remaining} baris tersisa)`,
      description: `Anda telah menuntaskan ${input.hiraganaRowsCompleted} dari ${input.hiraganaRowsTotal} baris Gojūon Hiragana.`,
      href: "/kana/hiragana",
    };
  }

  if (input.katakanaRowsCompleted < input.katakanaRowsTotal) {
    const remaining = input.katakanaRowsTotal - input.katakanaRowsCompleted;
    if (input.katakanaRowsCompleted === 0) {
      return {
        title: "Lanjut ke 46 huruf dasar Katakana",
        description: `Hiragana tuntas! Kuasai ${input.katakanaRowsTotal} baris Katakana untuk membaca kata serapan.`,
        href: "/kana/katakana",
      };
    }
    return {
      title: `Lanjutkan Katakana (${remaining} baris tersisa)`,
      description: `Anda telah menuntaskan ${input.katakanaRowsCompleted} dari ${input.katakanaRowsTotal} baris Gojūon Katakana.`,
      href: "/kana/katakana",
    };
  }

  if (input.srsDueCount > 0) {
    return {
      title: `Selesaikan ${input.srsDueCount} kartu hafalan hari ini`,
      description: `Ada ${input.srsDueCount} kartu kosakata & kanji yang jatuh tempo untuk diulang.`,
      href: "/hafalan",
    };
  }

  if (input.grammarChaptersCompleted < input.grammarChaptersTotal) {
    const chapter = Math.min(
      Math.max(1, input.nextGrammarChapter),
      input.grammarChaptersTotal,
    );
    return {
      title: `Pelajari Tata Bahasa Bab ${chapter}`,
      description: `Anda telah menyelesaikan ${input.grammarChaptersCompleted} dari ${input.grammarChaptersTotal} bab tata bahasa dasar N5.`,
      href: `/tata-bahasa/${chapter}`,
    };
  }

  return {
    title: "Uji pemahaman dengan Tes Tata Bahasa N5",
    description:
      "Seluruh baris Kana dan 25 bab Tata Bahasa telah tuntas. Pertajam akurasi lewat latihan campuran.",
    href: "/tes/tata-bahasa",
  };
}

export function computeProgressSummary(
  input: ComputeProgressSummaryInput,
): ProgressSummaryData {
  const now = input.now ?? new Date();
  const nowMs = now.getTime();

  const hiraganaDone = new Set<string>();
  const katakanaDone = new Set<string>();
  for (const ref of input.completedKanaRows) {
    const [script, rowKey] = ref.split(":");
    if (!rowKey || !GOJUON_ROW_SET.has(rowKey)) continue;
    if (script === "hiragana") hiraganaDone.add(rowKey);
    if (script === "katakana") katakanaDone.add(rowKey);
  }

  const completedChapterSet = new Set(
    input.completedGrammarChapters.filter(
      (ch) => Number.isInteger(ch) && ch >= 1 && ch <= TOTAL_GRAMMAR_CHAPTERS,
    ),
  );

  let nextGrammarChapter = TOTAL_GRAMMAR_CHAPTERS;
  for (let ch = 1; ch <= TOTAL_GRAMMAR_CHAPTERS; ch++) {
    if (!completedChapterSet.has(ch)) {
      nextGrammarChapter = ch;
      break;
    }
  }

  let dueReviewCount = 0;
  let newCardsTotal = 0;
  let reviewedNewToday = 0;

  for (const card of input.srsCards) {
    if (card.firstReviewedAt === null) {
      newCardsTotal++;
    } else {
      if (isSameWibDay(card.firstReviewedAt, now)) {
        reviewedNewToday++;
      }
      const dueMs = new Date(card.dueAt).getTime();
      if (!Number.isNaN(dueMs) && dueMs <= nowMs) {
        dueReviewCount++;
      }
    }
  }

  const remainingNewQuota = Math.max(0, input.dailyNewCards - reviewedNewToday);
  const newDueToday = Math.min(newCardsTotal, remainingNewQuota);
  const srsDueCount = dueReviewCount + newDueToday;

  const recentQuizzes: RecentQuizSummaryDto[] = input.quizSessions
    .filter((s) => s.finishedAt !== null)
    .sort((a, b) => {
      const tA = new Date(a.finishedAt ?? 0).getTime();
      const tB = new Date(b.finishedAt ?? 0).getTime();
      return tB - tA;
    })
    .slice(0, 5)
    .map((s) => ({
      sessionId: s.sessionId,
      kind: s.kind,
      scorePercent: s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0,
      finishedAt: s.finishedAt ?? s.startedAt,
    }));

  const nextAction = computeNextAction({
    hiraganaRowsCompleted: hiraganaDone.size,
    hiraganaRowsTotal: TOTAL_GOJUON_ROWS,
    katakanaRowsCompleted: katakanaDone.size,
    katakanaRowsTotal: TOTAL_GOJUON_ROWS,
    srsDueCount,
    grammarChaptersCompleted: completedChapterSet.size,
    grammarChaptersTotal: TOTAL_GRAMMAR_CHAPTERS,
    nextGrammarChapter,
  });

  return {
    hiraganaRowsCompleted: hiraganaDone.size,
    hiraganaRowsTotal: TOTAL_GOJUON_ROWS,
    katakanaRowsCompleted: katakanaDone.size,
    katakanaRowsTotal: TOTAL_GOJUON_ROWS,
    grammarChaptersCompleted: completedChapterSet.size,
    grammarChaptersTotal: TOTAL_GRAMMAR_CHAPTERS,
    srsDueCount,
    srsTotalCards: input.srsCards.length,
    recentQuizzes,
    nextAction,
  };
}
