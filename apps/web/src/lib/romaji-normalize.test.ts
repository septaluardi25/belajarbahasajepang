import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  isRomajiAnswerCorrect,
  normalizeToCanonicalHiragana,
} from "./romaji-normalize";

describe("romaji-normalize", () => {
  it("menerima padanan Hepburn dan Kunrei-shiki (shi/si, tsu/tu, chi/ti, fu/hu, ji/zi)", () => {
    assert.equal(isRomajiAnswerCorrect("shi", "し"), true);
    assert.equal(isRomajiAnswerCorrect("si", "し"), true);
    assert.equal(isRomajiAnswerCorrect("tsu", "つ"), true);
    assert.equal(isRomajiAnswerCorrect("tu", "つ"), true);
    assert.equal(isRomajiAnswerCorrect("chi", "ち"), true);
    assert.equal(isRomajiAnswerCorrect("ti", "ち"), true);
    assert.equal(isRomajiAnswerCorrect("fu", "ふ"), true);
    assert.equal(isRomajiAnswerCorrect("hu", "ふ"), true);
    assert.equal(isRomajiAnswerCorrect("ji", "じ"), true);
    assert.equal(isRomajiAnswerCorrect("zi", "じ"), true);
    assert.equal(isRomajiAnswerCorrect("chizu", "ちず"), true);
    assert.equal(isRomajiAnswerCorrect("tizu", "ちず"), true);
  });

  it("menormalkan n, nn, dan m sebelum b/p/m (shinbun / sinbun / shimbun / shinnbun)", () => {
    for (const variant of ["shinbun", "sinbun", "shimbun", "shinnbun", "simbun"]) {
      assert.equal(
        isRomajiAnswerCorrect(variant, "しんぶん"),
        true,
        `Varian ${variant} seharusnya diterima untuk しんぶん`,
      );
    }
  });

  it("menerima sokuon (konsonan ganda) pada kata seperti きっぷ dan がっこう", () => {
    assert.equal(isRomajiAnswerCorrect("kippu", "きっぷ"), true);
    assert.equal(isRomajiAnswerCorrect("gakkou", "がっこう"), true);
    assert.equal(isRomajiAnswerCorrect("kipu", "きっぷ"), false);
  });

  it("menerima vokal panjang dan makron (koohii, kōhī, kouhii) untuk コーヒー serta menolak kohii", () => {
    assert.equal(isRomajiAnswerCorrect("koohii", "コーヒー"), true);
    assert.equal(isRomajiAnswerCorrect("kōhī", "コーヒー"), true);
    assert.equal(isRomajiAnswerCorrect("kouhii", "コーヒー"), true);
    assert.equal(isRomajiAnswerCorrect("ko-hi-", "コーヒー"), false);
    assert.equal(isRomajiAnswerCorrect("kohii", "コーヒー"), false);
  });

  it("mengabaikan huruf kapital, spasi, dan tanda hubung serta menolak input tidak valid", () => {
    assert.equal(isRomajiAnswerCorrect("  SHA-SHIN ", "しゃしん"), true);
    assert.equal(isRomajiAnswerCorrect("", "あ"), false);
    assert.equal(isRomajiAnswerCorrect("xyz", "あ"), false);
    assert.equal(normalizeToCanonicalHiragana("  "), "");
  });
});
