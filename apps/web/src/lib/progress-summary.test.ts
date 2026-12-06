import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { GOJUON_ROW_KEYS } from "@samido/shared";

import {
  computeNextAction,
  computeProgressSummary,
} from "./progress-summary";

describe("progress-summary — Prioritas nextAction & Agregasi Dasbor", () => {
  it("kondisi awal 0% mengarahkan ke /kana/hiragana (Prioritas 1)", () => {
    const summary = computeProgressSummary({
      completedKanaRows: [],
      completedGrammarChapters: [],
      srsCards: [],
      dailyNewCards: 10,
      quizSessions: [],
    });

    assert.equal(summary.hiraganaRowsCompleted, 0);
    assert.equal(summary.hiraganaRowsTotal, 11);
    assert.equal(summary.katakanaRowsCompleted, 0);
    assert.equal(summary.grammarChaptersCompleted, 0);
    assert.equal(summary.srsDueCount, 0);
    assert.equal(summary.nextAction.href, "/kana/hiragana");
  });

  it("mengikuti urutan prioritas 1 -> 2 -> 3 -> 4 -> 5", () => {
    // Prioritas 1: Hiragana belum selesai
    assert.equal(
      computeNextAction({
        hiraganaRowsCompleted: 5,
        hiraganaRowsTotal: 11,
        katakanaRowsCompleted: 0,
        katakanaRowsTotal: 11,
        srsDueCount: 10,
        grammarChaptersCompleted: 0,
        grammarChaptersTotal: 25,
        nextGrammarChapter: 1,
      }).href,
      "/kana/hiragana",
    );

    // Prioritas 2: Hiragana selesai, Katakana belum selesai
    assert.equal(
      computeNextAction({
        hiraganaRowsCompleted: 11,
        hiraganaRowsTotal: 11,
        katakanaRowsCompleted: 4,
        katakanaRowsTotal: 11,
        srsDueCount: 10,
        grammarChaptersCompleted: 0,
        grammarChaptersTotal: 25,
        nextGrammarChapter: 1,
      }).href,
      "/kana/katakana",
    );

    // Prioritas 3: Hiragana & Katakana selesai, ada kartu SRS jatuh tempo
    assert.equal(
      computeNextAction({
        hiraganaRowsCompleted: 11,
        hiraganaRowsTotal: 11,
        katakanaRowsCompleted: 11,
        katakanaRowsTotal: 11,
        srsDueCount: 7,
        grammarChaptersCompleted: 2,
        grammarChaptersTotal: 25,
        nextGrammarChapter: 3,
      }).href,
      "/hafalan",
    );

    // Prioritas 4: Kana selesai, SRS kosong, ada bab tata bahasa belum selesai
    assert.equal(
      computeNextAction({
        hiraganaRowsCompleted: 11,
        hiraganaRowsTotal: 11,
        katakanaRowsCompleted: 11,
        katakanaRowsTotal: 11,
        srsDueCount: 0,
        grammarChaptersCompleted: 5,
        grammarChaptersTotal: 25,
        nextGrammarChapter: 6,
      }).href,
      "/tata-bahasa/6",
    );

    // Prioritas 5: Semua tuntas
    assert.equal(
      computeNextAction({
        hiraganaRowsCompleted: 11,
        hiraganaRowsTotal: 11,
        katakanaRowsCompleted: 11,
        katakanaRowsTotal: 11,
        srsDueCount: 0,
        grammarChaptersCompleted: 25,
        grammarChaptersTotal: 25,
        nextGrammarChapter: 25,
      }).href,
      "/tes/tata-bahasa",
    );
  });

  it("menghitung bab tata bahasa berikutnya dari celah bab pertama yang belum selesai", () => {
    const allHiragana = GOJUON_ROW_KEYS.map((r) => `hiragana:${r}`);
    const allKatakana = GOJUON_ROW_KEYS.map((r) => `katakana:${r}`);

    const summary = computeProgressSummary({
      completedKanaRows: [...allHiragana, ...allKatakana],
      completedGrammarChapters: [1, 2, 4],
      srsCards: [],
      dailyNewCards: 10,
      quizSessions: [],
    });

    assert.equal(summary.grammarChaptersCompleted, 3);
    assert.equal(summary.nextAction.href, "/tata-bahasa/3");
  });
});
