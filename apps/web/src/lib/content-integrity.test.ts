import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

import {
  grammarLessonSeedListSchema,
  grammarQuestionSeedListSchema,
  kanaSeedListSchema,
  kanaWordSeedListSchema,
  kanjiSeedListSchema,
  THEMATIC_GROUPS,
  thematicLessonSeedListSchema,
  vocabularySeedListSchema,
} from "@samido/shared";

const publicDir = path.resolve(import.meta.dirname, "../../public");
const dataDir = path.join(publicDir, "data");
const kanjivgDir = path.join(publicDir, "kanjivg");

function loadJson(fileName: string): unknown {
  return JSON.parse(fs.readFileSync(path.join(dataDir, fileName), "utf8"));
}

// Regex penanda karakter khusus Kana
const DAKUTEN_HANDAKUTEN_RE =
  /[がぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽガギグゲゴザジズゼゾダヂヅデドバビブベボパピプペポヴ]/;
const YOON_RE = /[ゃゅょャュョ]/;
const SOKUON_OR_LONG_RE = /[っッー]/;

describe("content-integrity — Validasi 7 Dataset Materi Statis & 106 SVG KanjiVG", () => {
  it("kana.json valid terhadap Zod, berjumlah 211 huruf, >= 2 contoh kata, dan catatan huruf mirip lengkap", () => {
    const parsed = kanaSeedListSchema.parse(loadJson("kana.json"));
    assert.equal(parsed.length, 211);

    for (const item of parsed) {
      assert.ok(
        item.examples.length >= 2,
        `${item.script}:${item.char} harus punya >= 2 contoh kata`,
      );
    }

    const byKey = new Map(parsed.map((k) => [`${k.script}:${k.char}`, k]));
    for (const mustHaveNote of [
      "hiragana:あ",
      "hiragana:お",
      "hiragana:は",
      "hiragana:へ",
      "hiragana:を",
      "hiragana:ん",
      "hiragana:ふ",
      "hiragana:し",
      "hiragana:つ",
      "hiragana:り",
      "hiragana:きゃ",
      "hiragana:しゃ",
      "hiragana:ちゃ",
      "katakana:ヲ",
      "katakana:ク",
      "katakana:タ",
      "katakana:ケ",
      "katakana:ア",
      "katakana:マ",
      "katakana:コ",
      "katakana:ユ",
      "katakana:ヨ",
      "katakana:ウ",
      "katakana:ワ",
      "katakana:フ",
      "katakana:ラ",
      "katakana:リ",
      "katakana:ル",
    ]) {
      assert.ok(
        byKey.get(mustHaveNote)?.confusion_note,
        `${mustHaveNote} harus memiliki confusion_note`,
      );
    }
  });

  it("kana_words.json valid, >= 60 kata per (script, level), 0 duplikat, dan 0 bug level", () => {
    const parsed = kanaWordSeedListSchema.parse(loadJson("kana_words.json"));
    const seen = new Set<string>();
    const counts = new Map<string, number>();

    for (const w of parsed) {
      const key = `${w.script}:${w.word}`;
      assert.equal(seen.has(key), false, `Kata duplikat ditemukan: ${key}`);
      seen.add(key);

      const bucket = `${w.script}:${w.level}`;
      counts.set(bucket, (counts.get(bucket) ?? 0) + 1);

      if (w.level === 1) {
        assert.equal(
          DAKUTEN_HANDAKUTEN_RE.test(w.word),
          false,
          `Bug Level 1 mengandung dakuten/handakuten: ${key}`,
        );
        assert.equal(
          YOON_RE.test(w.word),
          false,
          `Bug Level 1 mengandung yōon: ${key}`,
        );
        assert.equal(
          SOKUON_OR_LONG_RE.test(w.word),
          false,
          `Bug Level 1 mengandung sokuon/ー: ${key}`,
        );
      }

      if (w.level === 2) {
        assert.equal(
          YOON_RE.test(w.word),
          false,
          `Bug Level 2 mengandung yōon: ${key}`,
        );
        assert.equal(
          SOKUON_OR_LONG_RE.test(w.word),
          false,
          `Bug Level 2 mengandung sokuon/ー: ${key}`,
        );
      }
    }

    for (const script of ["hiragana", "katakana"]) {
      for (const level of [1, 2, 3, 4]) {
        const c = counts.get(`${script}:${level}`) ?? 0;
        assert.ok(c >= 60, `Slot ${script} Level ${level} hanya ${c} kata (< 60)`);
      }
    }
  });

  it("grammar_lessons.json valid (25 bab), semua poin >= 3 diagram S-O-P, dan Bab 8/12/20 memiliki conjugation-table", () => {
    const parsed = grammarLessonSeedListSchema.parse(
      loadJson("grammar_lessons.json"),
    );
    assert.equal(parsed.length, 25);

    const chaptersWithConjTable = new Set<number>();
    for (const lesson of parsed) {
      for (const point of lesson.points) {
        const examples = point.content.filter((b) => b.type === "example");
        assert.ok(
          examples.length >= 3,
          `Bab ${lesson.chapter} (${point.title}) kurang dari 3 diagram contoh`,
        );
        const textBlocks = point.content.filter((b) => b.type === "text");
        const totalTextLen = textBlocks.reduce((acc, b) => acc + b.md.length, 0);
        assert.ok(
          totalTextLen >= 200,
          `Bab ${lesson.chapter} (${point.title}) penjelasan terlalu singkat (${totalTextLen} < 200 karakter)`,
        );
        for (const tb of textBlocks) {
          const stripped = tb.md.replace(/\{[^|{}]+\|[^|{}]+\}/g, "");
          assert.equal(
            /[\u4E00-\u9FFF]/.test(stripped),
            false,
            `Bab ${lesson.chapter} (${point.title}) memiliki kanji tanpa furigana {K|k} di blok text`,
          );
        }
        if (point.content.some((b) => b.type === "conjugation-table")) {
          chaptersWithConjTable.add(lesson.chapter);
        }
      }
    }

    for (const requiredCh of [8, 12, 20]) {
      assert.ok(
        chaptersWithConjTable.has(requiredCh),
        `Bab ${requiredCh} wajib memiliki blok conjugation-table`,
      );
    }
  });

  it("grammar_questions.json valid (>= 15 soal/bab untuk 25 bab), 4 tipe lengkap, 0 jawaban invalid & 0 duplikat", () => {
    const parsed = grammarQuestionSeedListSchema.parse(
      loadJson("grammar_questions.json"),
    );
    const perChapter = new Map<number, number>();
    const typesSeen = new Set<string>();
    const promptSeen = new Set<string>();

    for (const q of parsed) {
      perChapter.set(q.chapter, (perChapter.get(q.chapter) ?? 0) + 1);
      typesSeen.add(q.type);
      assert.ok(
        q.explanation.length >= 60,
        `Penjelasan soal Bab ${q.chapter} [${q.type}] terlalu singkat (${q.explanation.length} < 60 karakter): ${q.explanation}`,
      );

      const promptKey = `${q.chapter}:${q.type}:${JSON.stringify(q.prompt_json)}`;
      assert.equal(
        promptSeen.has(promptKey),
        false,
        `Duplikat soal tata bahasa ditemukan: ${promptKey}`,
      );
      promptSeen.add(promptKey);

      if (q.type === "particle" || q.type === "mcq") {
        assert.ok(
          q.answer_json.some((ans) => q.options_json.includes(ans)),
          `Jawaban tidak ada dalam options_json pada Bab ${q.chapter}: ${JSON.stringify(q.prompt_json)}`,
        );
      }

      if (q.type === "reorder") {
        const joinedOptions = q.options_json
          .join("")
          .replace(/\s+/g, "")
          .replace(/[。．.、,]/g, "");
        const primaryClean = q.answer_json[0]!
          .replace(/\s+/g, "")
          .replace(/[。．.、,]/g, "");
        assert.equal(
          joinedOptions.length,
          primaryClean.length,
          `Panjang chip reorder tidak cocok pada Bab ${q.chapter}`,
        );
      }
    }

    for (let ch = 1; ch <= 25; ch++) {
      const count = perChapter.get(ch) ?? 0;
      assert.ok(count >= 15, `Bab ${ch} hanya memiliki ${count} soal (< 15)`);
    }

    for (const t of ["particle", "conjugation", "reorder", "mcq"]) {
      assert.ok(typesSeen.has(t), `Tipe soal ${t} tidak ditemukan`);
    }
  });

  it("vocabulary.json valid (>= 25 kata/bab untuk Bab 1–25), 0 duplikat murni lintas bab, ID unik", () => {
    const parsed = vocabularySeedListSchema.parse(loadJson("vocabulary.json"));
    const perChapter = new Map<number, number>();
    const seenIds = new Set<number>();
    const seenPureDup = new Map<string, number>();

    for (const v of parsed) {
      perChapter.set(v.chapter, (perChapter.get(v.chapter) ?? 0) + 1);
      if (v.id !== undefined) {
        assert.equal(seenIds.has(v.id), false, `ID kosakata duplikat: ${v.id}`);
        seenIds.add(v.id);
      }
      const pureKey = `${v.kana}::${v.meaning_id.trim().toLowerCase()}`;
      assert.equal(
        seenPureDup.has(pureKey),
        false,
        `Duplikat kosakata murni lintas bab: ${pureKey} (Bab ${seenPureDup.get(pureKey)} & Bab ${v.chapter})`,
      );
      seenPureDup.set(pureKey, v.chapter);
    }

    for (let ch = 1; ch <= 25; ch++) {
      const count = perChapter.get(ch) ?? 0;
      assert.ok(count >= 25, `Kosakata Bab ${ch} hanya ${count} kata (< 25)`);
    }
  });

  it("kanji.json valid (>= 106 kanji termasuk 何・語・車・道・家・町) & 100% cocok stroke_count dengan SVG KanjiVG", () => {
    const parsed = kanjiSeedListSchema.parse(loadJson("kanji.json"));
    assert.ok(parsed.length >= 106, `Jumlah kanji ${parsed.length} (< 106)`);

    const chars = new Set(parsed.map((k) => k.character));
    for (const mustExist of ["何", "語", "車", "道", "家", "町"]) {
      assert.ok(chars.has(mustExist), `Kanji inti N5 ${mustExist} belum ada`);
    }

    const hana = parsed.find((k) => k.character === "花");
    assert.ok(
      hana?.examples.some((e) => e.reading_type === "on") &&
        hana?.examples.some((e) => e.reading_type === "kun"),
      "Kanji 花 harus memiliki contoh bacaan on dan kun",
    );

    for (const k of parsed) {
      assert.ok(
        typeof k.mnemonic_id === "string" && k.mnemonic_id.length >= 15,
        `Kanji ${k.character} harus memiliki mnemonic_id minimal 15 karakter`,
      );
      if (k.onyomi.length > 0) {
        assert.ok(
          k.examples.some((e) => e.reading_type === "on"),
          `Kanji ${k.character} memiliki onyomi tetapi belum memiliki contoh kata reading_type 'on'`,
        );
      }
      const svgPath = path.join(kanjivgDir, k.kanjivg_file);
      assert.ok(
        fs.existsSync(svgPath),
        `File SVG KanjiVG tidak ditemukan: ${k.kanjivg_file} (${k.character})`,
      );
      const svgContent = fs.readFileSync(svgPath, "utf8");
      const pathCount = (svgContent.match(/<path\b/g) ?? []).length;
      assert.equal(
        pathCount,
        k.stroke_count,
        `Mismatch jumlah goresan untuk ${k.character} (${k.kanjivg_file}): JSON=${k.stroke_count} vs SVG=${pathCount}`,
      );
    }
  });

  it("thematic_lessons.json valid (13 modul, 5 kelompok, >= 220 entri, 0 duplikat ID, pengecualian kunci bertanda)", () => {
    const parsed = thematicLessonSeedListSchema.parse(
      loadJson("thematic_lessons.json"),
    );
    assert.equal(parsed.length, 13, `Jumlah modul tematik ${parsed.length} (!== 13)`);

    const slugs = new Set<string>();
    const groupsSeen = new Set<string>();
    const itemIds = new Set<string>();
    const allItemsByKana = new Map<string, boolean>();
    let totalItems = 0;

    for (const lesson of parsed) {
      assert.equal(slugs.has(lesson.slug), false, `Slug tematik duplikat: ${lesson.slug}`);
      slugs.add(lesson.slug);
      groupsSeen.add(lesson.group_key);

      for (const item of lesson.items) {
        assert.equal(itemIds.has(item.id), false, `ID item tematik duplikat: ${item.id}`);
        itemIds.add(item.id);
        totalItems += 1;
        if (item.is_exception) {
          allItemsByKana.set(item.kana, true);
        }
      }
    }

    assert.ok(totalItems >= 220, `Total entri tematik hanya ${totalItems} (< 220)`);

    for (const grp of THEMATIC_GROUPS) {
      assert.ok(groupsSeen.has(grp), `Kelompok tematik ${grp} belum memiliki modul`);
    }

    const bySlug = new Map(parsed.map((l) => [l.slug, l]));
    const requiredMinCounts: Array<[string, number]> = [
      ["nama-hari", 8],
      ["nama-bulan", 13],
      ["tanggal", 31],
      ["jam-dan-menit", 24],
      ["waktu-relatif", 24],
      ["warna", 12],
    ];
    for (const [reqSlug, minCount] of requiredMinCounts) {
      const mod = bySlug.get(reqSlug);
      assert.ok(mod, `Modul tematik wajib '${reqSlug}' tidak ditemukan`);
      assert.ok(
        mod.items.length >= minCount,
        `Modul '${reqSlug}' hanya memiliki ${mod.items.length} entri (< ${minCount})`,
      );
    }

    for (const keyExceptionKana of [
      "しがつ",
      "くがつ",
      "よっか",
      "はつか",
      "よじ",
      "いっぷん",
      "さんびゃく",
    ]) {
      assert.equal(
        allItemsByKana.get(keyExceptionKana),
        true,
        `Bacaan pengecualian '${keyExceptionKana}' wajib bertanda is_exception: true`,
      );
    }
  });
});
