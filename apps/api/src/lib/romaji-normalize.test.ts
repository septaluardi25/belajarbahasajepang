import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { isRomajiAnswerCorrect } from "./romaji-normalize";

describe("romaji-normalize (F6.3 — DEVELOPMENT_PLAN.md §3.3.A)", () => {
  const testMatrix: Array<{
    key: string;
    accepted: string[];
    rejected: string[];
  }> = [
    {
      key: "しんぶん",
      accepted: ["shinbun", "sinbun", "shimbun", "shinnbun", "  SHIMBUN  "],
      rejected: ["shibun", "shinbu", ""],
    },
    {
      key: "つくえ",
      accepted: ["tsukue", "tukue"],
      rejected: ["sukue", "tsuku"],
    },
    {
      key: "コーヒー",
      accepted: ["koohii", "kōhī", "kouhii"],
      rejected: ["kohii", "kohi"],
    },
    {
      key: "きっぷ",
      accepted: ["kippu"],
      rejected: ["kipu", "kitpu"],
    },
    {
      key: "ちず",
      accepted: ["chizu", "tizu"],
      rejected: ["shizu", "cizu"],
    },
  ];

  for (const row of testMatrix) {
    it(`memvalidasi seluruh varian yang diterima dan ditolak untuk kunci "${row.key}"`, () => {
      for (const good of row.accepted) {
        assert.equal(
          isRomajiAnswerCorrect(good, row.key),
          true,
          `Seharusnya menerima "${good}" untuk kunci "${row.key}"`
        );
      }

      for (const bad of row.rejected) {
        assert.equal(
          isRomajiAnswerCorrect(bad, row.key),
          false,
          `Seharusnya menolak "${bad}" untuk kunci "${row.key}"`
        );
      }
    });
  }

  it("menerima varian Hepburn/Kunrei lainnya (fu/hu, ji/zi, sha/sya, cha/tya)", () => {
    assert.equal(isRomajiAnswerCorrect("fuyu", "ふゆ"), true);
    assert.equal(isRomajiAnswerCorrect("huyu", "ふゆ"), true);
    assert.equal(isRomajiAnswerCorrect("jisho", "じしょ"), true);
    assert.equal(isRomajiAnswerCorrect("zisyo", "じしょ"), true);
    assert.equal(isRomajiAnswerCorrect("ocha", "おちゃ"), true);
    assert.equal(isRomajiAnswerCorrect("otya", "おちゃ"), true);
  });
});
